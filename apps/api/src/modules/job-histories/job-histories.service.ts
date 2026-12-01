import { ConflictException, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { ErrorCode, JobHistoryStatus, JobTrigger, JobTaskStatus } from '@tomato/constants';
import type { JobHistoryError, JobHistoryLog, JobHistoryParams, JobHistorySummary, JobHistoryTaskDetail, JobHistoryView, Paginated, UserSummary } from '@tomato/types';
import { JobsService } from '../jobs/jobs.service';
import { ListJobHistoriesQueryDto } from './dto/list-job-histories-query.dto';
import { JobHistoriesRepository } from './job-histories.repository';
import type { JobHistoryListRecord, JobHistoryRecord } from './job-histories.types';
import { JobRunnerService } from './job-runner.service';
import { toLogTime } from './log-time';

@Injectable()
export class JobHistoriesService {
  /** One run per job at a time */
  private readonly runningJobIds = new Set<string>();

  constructor(
    private readonly jobHistoriesRepository: JobHistoriesRepository,
    private readonly jobsService: JobsService,
    private readonly jobRunnerService: JobRunnerService,
  ) {}

  async findPage({ jobId, status, from, to, limit, offset }: ListJobHistoriesQueryDto): Promise<Paginated<JobHistorySummary>> {
    const filter = { jobId, status, from: from ? new Date(from) : undefined, to: to ? new Date(to) : undefined };
    const { items, total } = await this.jobHistoriesRepository.findPage(filter, limit, offset);
    return { items: items.map((history) => this.toSummary(history)), total };
  }

  async findOne(id: string): Promise<JobHistoryView> {
    const history = await this.jobHistoriesRepository.findById(id);
    if (!history) throw new NotFoundException({ code: ErrorCode.JOB_HISTORY_NOT_FOUND });
    return this.toView(history);
  }

  /** Saves a running history and runs the job in the background; `cronExpression` is the schedule that started it */
  async start(jobId: string, trigger: JobTrigger, user: UserSummary | null, runAt = new Date(), cronExpression: string | null = null): Promise<JobHistorySummary> {
    const job = await this.jobsService.findToRun(jobId);
    if (trigger === JobTrigger.MANUAL && !job.manualTrigger?.isActive) throw new UnprocessableEntityException({ code: ErrorCode.JOB_MANUAL_RUN_DISABLED });
    if (this.runningJobIds.has(jobId)) throw new ConflictException({ code: ErrorCode.JOB_ALREADY_RUNNING });
    this.runningJobIds.add(jobId);
    try {
      const logAt = toLogTime(runAt, job.offsetDay, job.offsetTime);
      const params: JobHistoryParams = {
        cronExpression,
        runAt: runAt.toISOString(),
        logAt: logAt.toISOString(),
        offsetDay: job.offsetDay,
        offsetTime: job.offsetTime,
        triggeredBy: user && { id: user.id, name: user.name, username: user.username },
      };
      const history = await this.jobHistoriesRepository.create({ jobId, trigger, taskCount: job.tasks.length, params });
      void this.jobRunnerService.run(job, history.id, logAt).finally(() => this.runningJobIds.delete(jobId));
      return this.toSummary(history);
    } catch (error) {
      this.runningJobIds.delete(jobId);
      throw error;
    }
  }

  /** Runs cut by a restart stay `RUNNING`; fails them */
  failInterrupted(): Promise<number> {
    return this.jobHistoriesRepository.failRunning({ code: ErrorCode.JOB_INTERRUPTED });
  }

  private toSummary({ id, job, trigger, status, taskCount, details, startedAt, finishedAt }: JobHistoryListRecord): JobHistorySummary {
    return {
      id,
      job,
      trigger: trigger as JobTrigger,
      status: status as JobHistoryStatus,
      taskCount,
      failedTaskCount: (details as unknown as JobHistoryTaskDetail[]).filter(({ status: taskStatus }) => taskStatus === JobTaskStatus.FAILED).length,
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt?.toISOString() ?? null,
    };
  }

  private toView(history: JobHistoryRecord): JobHistoryView {
    return {
      ...this.toSummary(history),
      params: history.params as unknown as JobHistoryParams,
      details: history.details as unknown as JobHistoryTaskDetail[],
      logs: history.logs as unknown as JobHistoryLog[],
      errors: history.errors as unknown as JobHistoryError[],
    };
  }
}
