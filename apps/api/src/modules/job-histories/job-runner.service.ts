import { Injectable, Logger } from '@nestjs/common';
import { type AnalysisSchema, JobHistoryStatus, JobLogLevel, JobTaskStatus } from '@tomato/constants';
import type { JobHistoryTaskDetail } from '@tomato/types';
import { basename } from 'node:path';
import type { LogAnalysisSchema } from '../add-ons/add-ons.types';
import { AnalysesService } from '../analyses/analyses.service';
import { AnalysisResultService } from '../analysis-result/analysis-result.service';
import { ShareStorageService } from '../files/share-storage.service';
import type { JobToRun } from '../jobs/jobs.types';
import { resolvePlaceholders } from '../log-sources/log-file-path';
import { LogSourcesService } from '../log-sources/log-sources.service';
import { toJobError } from './job-error';
import { JobHistoriesRepository } from './job-histories.repository';
import type { JobRunState } from './job-histories.types';

type Task = JobToRun['tasks'][number];

type AnalysisTask = NonNullable<Task['analysis']>;

type Log = (level: JobLogLevel, message: string) => void;

const statusOf = (failed: number, total: number) => {
  if (failed === 0) return JobHistoryStatus.COMPLETED;
  return failed === total ? JobHistoryStatus.FAILED : JobHistoryStatus.PARTIAL;
};

@Injectable()
export class JobRunnerService {
  private readonly logger = new Logger(JobRunnerService.name);

  constructor(
    private readonly jobHistoriesRepository: JobHistoriesRepository,
    private readonly logSourcesService: LogSourcesService,
    private readonly shareStorageService: ShareStorageService,
    private readonly analysesService: AnalysesService,
    private readonly analysisResultService: AnalysisResultService,
  ) {}

  /** Runs the tasks one by one, saving the history after each; never throws */
  async run(job: JobToRun, historyId: string, runAt: Date): Promise<void> {
    const state: JobRunState = { details: [], logs: [], errors: [] };
    const log: Log = (level, message) => state.logs.push({ at: new Date().toISOString(), level, message });
    try {
      log(JobLogLevel.INFO, `Started "${job.name}" with ${job.tasks.length} task(s), {date}/{time} from ${runAt.toISOString()}`);
      for (const { analysis, ...task } of job.tasks) {
        if (!analysis) continue;
        state.details.push(await this.runTask(task, analysis, runAt, state, log));
        await this.jobHistoriesRepository.saveProgress(historyId, state);
      }
      const failed = state.details.filter(({ status }) => status === JobTaskStatus.FAILED).length;
      log(failed ? JobLogLevel.WARN : JobLogLevel.INFO, `Finished: ${state.details.length - failed}/${state.details.length} task(s) completed`);
      await this.jobHistoriesRepository.finish(historyId, statusOf(failed, state.details.length), state);
    } catch (error) {
      state.errors.push(toJobError(error));
      log(JobLogLevel.ERROR, 'Stopped by an unexpected error');
      try {
        await this.jobHistoriesRepository.finish(historyId, JobHistoryStatus.FAILED, state);
      } catch (cause) {
        this.logger.error(`Job history ${historyId} could not be saved`, cause instanceof Error ? cause.stack : String(cause));
      }
    }
  }

  private async runTask(
    { id, name }: Pick<Task, 'id' | 'name'>,
    { logSource, repo, schema, addOn, title }: AnalysisTask,
    runAt: Date,
    state: JobRunState,
    log: Log,
  ): Promise<JobHistoryTaskDetail> {
    const startedAt = new Date().toISOString();
    const detail: JobHistoryTaskDetail = {
      taskId: id,
      name,
      schema: schema as AnalysisSchema,
      addOn,
      repo: { id: repo.id, name: repo.name, slug: repo.slug },
      logSource: this.logSourcesService.toSummary(logSource),
      file: null,
      title: resolvePlaceholders(title, logSource, runAt),
      status: JobTaskStatus.FAILED,
      analysisId: null,
      issueCount: null,
      startedAt,
      finishedAt: startedAt,
    };
    try {
      const file = this.logSourcesService.resolvePath(logSource, runAt);
      detail.file = file;
      log(JobLogLevel.INFO, `[${name}] Reading ${file}`);
      await this.shareStorageService.verifyFile(file);
      const created = await this.analysesService.createFromFile(
        { repoId: repo.id, schema: schema as LogAnalysisSchema, title: detail.title, addOn },
        { originalname: basename(file), path: file },
      );
      detail.analysisId = created.id;
      log(JobLogLevel.INFO, `[${name}] Analysing "${detail.title}" (${schema}) in ${repo.name}`);
      const result = await this.analysisResultService.run({ analysisId: created.id });
      detail.issueCount = result.issueCount;
      detail.status = JobTaskStatus.COMPLETED;
      log(JobLogLevel.INFO, `[${name}] Completed with ${result.issueCount} issue(s)`);
    } catch (error) {
      const jobError = toJobError(error, id);
      state.errors.push(jobError);
      log(JobLogLevel.ERROR, `[${name}] Failed: ${jobError.code}${jobError.detail ? ` ${jobError.detail}` : ''}`);
    }
    detail.finishedAt = new Date().toISOString();
    return detail;
  }
}
