import {
  HttpException,
  Injectable,
  Logger,
  type OnApplicationBootstrap,
} from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { SchedulerRegistry } from "@nestjs/schedule";
import { JobEvent, JobTrigger } from "@tomato/constants";
import type { JobSummary } from "@tomato/types";
import { CronJob } from "cron";
import { JobsService } from "../jobs/jobs.service";
import { JOB_CRON_PREFIX } from "./job-histories.constants";
import { JobHistoriesService } from "./job-histories.service";

type ScheduledJob = Pick<JobSummary, "id" | "cronExpression" | "isActive">;

const cronName = (jobId: string) => `${JOB_CRON_PREFIX}${jobId}`;

/** One cron per active job, kept in sync with job saves and deletes */
@Injectable()
export class JobSchedulerService implements OnApplicationBootstrap {
  private readonly logger = new Logger(JobSchedulerService.name);

  constructor(
    private readonly schedulerRegistry: SchedulerRegistry,
    private readonly jobsService: JobsService,
    private readonly jobHistoriesService: JobHistoriesService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const interrupted = await this.jobHistoriesService.failInterrupted();
    if (interrupted)
      this.logger.warn(
        `Failed ${interrupted} job run(s) interrupted by a restart`,
      );
    for (const job of await this.jobsService.findAll()) this.schedule(job);
  }

  @OnEvent(JobEvent.SAVED)
  schedule({ id, cronExpression, isActive }: ScheduledJob): void {
    this.unschedule({ id });
    if (!isActive) return;
    try {
      const cronJob = CronJob.from({
        cronTime: cronExpression,
        onTick: () => void this.fire(id),
        start: true,
      });
      this.schedulerRegistry.addCronJob(cronName(id), cronJob);
    } catch (error) {
      this.logger.error(
        `Job ${id} not scheduled: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  @OnEvent(JobEvent.DELETED)
  unschedule({ id }: Pick<ScheduledJob, "id">): void {
    const name = cronName(id);
    if (this.schedulerRegistry.doesExist("cron", name))
      this.schedulerRegistry.deleteCronJob(name);
  }

  private async fire(id: string): Promise<void> {
    try {
      await this.jobHistoriesService.start(id, JobTrigger.SCHEDULE, null);
    } catch (error) {
      const reason =
        error instanceof HttpException
          ? JSON.stringify(error.getResponse())
          : String(error);
      this.logger.warn(`Job ${id} skipped: ${reason}`);
    }
  }
}
