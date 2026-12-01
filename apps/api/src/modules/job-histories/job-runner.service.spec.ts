import { NotFoundException } from '@nestjs/common';
import { AnalysisSchema, ErrorCode, JobHistoryStatus, JobTaskStatus, JobTaskType, ResourceType } from '@tomato/constants';
import type { AnalysesService } from '../analyses/analyses.service';
import type { AnalysisResultService } from '../analysis-result/analysis-result.service';
import type { ShareStorageService } from '../files/share-storage.service';
import type { JobToRun } from '../jobs/jobs.types';
import type { ResourcesService } from '../resources/resources.service';
import type { JobHistoriesRepository } from './job-histories.repository';
import type { JobRunState } from './job-histories.types';
import { JobRunnerService } from './job-runner.service';

describe('JobRunnerService', () => {
  const runAt = new Date(2026, 10, 30, 1, 0, 0);
  const at = new Date('2026-11-01T00:00:00.000Z');
  const repo = { id: 'repo-1', name: 'acme/shop-api', slug: 'acme-shop-api' };
  const resource = {
    id: 'source-1',
    name: 'Slow API',
    type: ResourceType.LOCAL_FILE,
    filePattern: 'slow_api/prod-{date}.log',
    dateFormat: 'Y-m-d',
    timeFormat: 'H-i-s',
    createdAt: at,
    updatedAt: at,
  };
  const task = (id: string): JobToRun['tasks'][number] => ({
    id,
    jobId: 'job-1',
    type: JobTaskType.ANALYSIS,
    name: `Task ${id}`,
    position: 0,
    analysis: { jobTaskId: id, resourceId: resource.id, repoId: repo.id, schema: AnalysisSchema.API, addOn: 'leaneo', title: 'Daily {date}', resource, repo },
  });
  const job = (...ids: string[]): JobToRun => ({
    id: 'job-1',
    name: 'Leaneo daily',
    offsetDay: 0,
    offsetTime: 0,
    cronTriggers: [],
    manualTrigger: null,
    createdAt: at,
    updatedAt: at,
    tasks: ids.map(task),
  });

  let jobHistoriesRepository: jest.Mocked<Pick<JobHistoriesRepository, 'saveProgress' | 'finish'>>;
  let shareStorageService: jest.Mocked<Pick<ShareStorageService, 'verifyFile'>>;
  let analysesService: jest.Mocked<Pick<AnalysesService, 'createFromFile'>>;
  let analysisResultService: jest.Mocked<Pick<AnalysisResultService, 'run'>>;
  let jobRunnerService: JobRunnerService;

  const finished = () => jobHistoriesRepository.finish.mock.calls[0] as [string, JobHistoryStatus, JobRunState];

  beforeEach(() => {
    jobHistoriesRepository = { saveProgress: jest.fn(), finish: jest.fn() };
    shareStorageService = { verifyFile: jest.fn() };
    analysesService = { createFromFile: jest.fn().mockResolvedValue({ id: 'analysis-1' }) };
    analysisResultService = { run: jest.fn().mockResolvedValue({ issueCount: 3 }) };
    const resourcesService = {
      resolvePath: () => '/storage/slow_api/prod-2026-11-30.log',
      toSummary: ({ id, name, type }: typeof resource) => ({ id, name, type }),
    };
    jobRunnerService = new JobRunnerService(
      jobHistoriesRepository as unknown as JobHistoriesRepository,
      resourcesService as unknown as ResourcesService,
      shareStorageService as unknown as ShareStorageService,
      analysesService as unknown as AnalysesService,
      analysisResultService as unknown as AnalysisResultService,
    );
  });

  it('creates and runs an analysis from the resolved file', async () => {
    await jobRunnerService.run(job('a'), 'history-1', runAt);

    expect(analysesService.createFromFile).toHaveBeenCalledWith(
      { repoId: repo.id, schema: AnalysisSchema.API, title: 'Daily 2026-11-30', addOn: 'leaneo' },
      { originalname: 'prod-2026-11-30.log', path: '/storage/slow_api/prod-2026-11-30.log' },
    );
    expect(analysisResultService.run).toHaveBeenCalledWith({ analysisId: 'analysis-1' });
    const [id, status, { details, errors }] = finished();
    expect([id, status, errors]).toEqual(['history-1', JobHistoryStatus.COMPLETED, []]);
    expect(details).toEqual([
      expect.objectContaining({ taskId: 'a', status: JobTaskStatus.COMPLETED, analysisId: 'analysis-1', issueCount: 3, file: '/storage/slow_api/prod-2026-11-30.log' }),
    ]);
  });

  it('keeps going after a failed task and ends PARTIAL', async () => {
    shareStorageService.verifyFile.mockRejectedValueOnce(new NotFoundException({ code: ErrorCode.LOG_FILE_NOT_FOUND }));

    await jobRunnerService.run(job('a', 'b'), 'history-1', runAt);

    expect(jobHistoriesRepository.saveProgress).toHaveBeenCalledTimes(2);
    const [, status, { details, errors }] = finished();
    expect(status).toBe(JobHistoryStatus.PARTIAL);
    expect(details.map(({ status: taskStatus }) => taskStatus)).toEqual([JobTaskStatus.FAILED, JobTaskStatus.COMPLETED]);
    expect(errors).toEqual([{ taskId: 'a', code: ErrorCode.LOG_FILE_NOT_FOUND }]);
  });

  it('fails when every task fails, keeping the analysis of a failed run', async () => {
    analysisResultService.run.mockRejectedValue(new Error('duckdb'));

    await jobRunnerService.run(job('a'), 'history-1', runAt);

    const [, status, { details, errors }] = finished();
    expect(status).toBe(JobHistoryStatus.FAILED);
    expect(details[0]).toMatchObject({ analysisId: 'analysis-1', issueCount: null });
    expect(errors).toEqual([{ taskId: 'a', code: ErrorCode.INTERNAL_SERVER_ERROR, detail: 'duckdb' }]);
  });

  it('fails the run on an unexpected error without throwing', async () => {
    jobHistoriesRepository.saveProgress.mockRejectedValue(new Error('db down'));

    await expect(jobRunnerService.run(job('a'), 'history-1', runAt)).resolves.toBeUndefined();

    const [, status, { errors }] = finished();
    expect(status).toBe(JobHistoryStatus.FAILED);
    expect(errors).toEqual([{ code: ErrorCode.INTERNAL_SERVER_ERROR, detail: 'db down' }]);
  });
});
