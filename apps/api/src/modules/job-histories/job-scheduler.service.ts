import { HttpException, Injectable, Logger, type OnApplicationBootstrap } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import { SchedulerRegistry } from "@nestjs/schedule";
import { JobEvent, JobTrigger, JobTriggerType } from "@tomato/constants";
import type { JobSummary } from "@tomato/types";
import { CronJob } from "cron";
import { JobsService } from "../jobs/jobs.service";
import { JOB_CRON_PREFIX } from "./job-histories.constants";
import { JobHistoriesService } from "./job-histories.service";

type ScheduledJob = Pick<JobSummary, "id" | "triggers">;

const cronPrefix = (jobId: string) => `${JOB_CRON_PREFIX}${jobId}:`;

/** One cron per active cron trigger, kept in sync with job saves and deletes */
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
    if (interrupted) this.logger.warn(`Failed ${interrupted} job run(s) interrupted by a restart`);
    for (const job of await this.jobsService.findAll()) this.schedule(job);
  }

  @OnEvent(JobEvent.SAVED)
  schedule({ id, triggers }: ScheduledJob): void {
    this.unschedule({ id });
    triggers.forEach((trigger, index) => {
      if (trigger.type !== JobTriggerType.CRON || !trigger.isActive) return;
      try {
        const cronJob = CronJob.from({
          cronTime: trigger.cronExpression,
          onTick: () => void this.fire(id, trigger.cronExpression),
          start: true,
        });
        this.schedulerRegistry.addCronJob(`${cronPrefix(id)}${index}`, cronJob);
      } catch (error) {
        this.logger.error(`Job ${id} not scheduled on ${trigger.cronExpression}: ${error instanceof Error ? error.message : String(error)}`);
      }
    });
  }

  @OnEvent(JobEvent.DELETED)
  unschedule({ id }: Pick<ScheduledJob, "id">): void {
    for (const name of this.schedulerRegistry.getCronJobs().keys())
      if (name.startsWith(cronPrefix(id))) this.schedulerRegistry.deleteCronJob(name);
  }

  private async fire(id: string, cronExpression: string): Promise<void> {
    try {
      await this.jobHistoriesService.start(id, JobTrigger.SCHEDULE, null, new Date(), cronExpression);
    } catch (error) {
      const reason = error instanceof HttpException ? JSON.stringify(error.getResponse()) : String(error);
      this.logger.warn(`Job ${id} skipped: ${reason}`);
    }
  }
}
