import { NotFoundException, type HttpException } from '@nestjs/common';
import { ErrorCode, JobHistoryStatus, JobTaskStatus, JobTrigger } from '@tomato/constants';
import type { JobsService } from '../jobs/jobs.service';
import type { JobToRun } from '../jobs/jobs.types';
import type { JobHistoriesRepository } from './job-histories.repository';
import { JobHistoriesService } from './job-histories.service';
import type { JobHistoryRecord } from './job-histories.types';
import type { JobRunnerService } from './job-runner.service';

describe('JobHistoriesService', () => {
  const at = new Date('2026-11-30T01:00:00.000Z');
  const job = { id: 'job-1', name: 'Leaneo daily', offsetDay: -2, offsetTime: -1, manualTrigger: { isActive: true }, tasks: [{}, {}] } as unknown as JobToRun;
  const logAt = new Date('2026-11-28T00:00:00.000Z');
  const user = { id: 'user-1', name: 'Admin', username: 'admin' };
  const record = (overrides: Partial<JobHistoryRecord> = {}): JobHistoryRecord => ({
    id: 'history-1',
    jobId: job.id,
    job: { id: job.id, name: job.name },
    trigger: JobTrigger.MANUAL,
    status: JobHistoryStatus.RUNNING,
    taskCount: 2,
    params: {},
    details: [],
    logs: [],
    errors: [],
    startedAt: at,
    finishedAt: null,
    ...overrides,
  });
  const responseOf = async (promise: Promise<unknown>) => ((await promise.catch((e: Error) => e)) as HttpException).getResponse();

  let jobHistoriesRepository: jest.Mocked<Pick<JobHistoriesRepository, 'create' | 'findById' | 'findPage' | 'failRunning'>>;
  let jobsService: jest.Mocked<Pick<JobsService, 'findToRun'>>;
  let jobRunnerService: jest.Mocked<Pick<JobRunnerService, 'run'>>;
  let finishRun: () => void;
  let jobHistoriesService: JobHistoriesService;

  beforeEach(() => {
    jobHistoriesRepository = {
      create: jest.fn().mockResolvedValue(record()),
      findById: jest.fn(),
      findPage: jest.fn(),
      failRunning: jest.fn(),
    };
    jobsService = { findToRun: jest.fn().mockResolvedValue(job) };
    jobRunnerService = { run: jest.fn<Promise<void>, Parameters<JobRunnerService['run']>>(() => new Promise<void>((resolve) => (finishRun = resolve))) };
    jobHistoriesService = new JobHistoriesService(
      jobHistoriesRepository as unknown as JobHistoriesRepository,
      jobsService as unknown as JobsService,
      jobRunnerService as unknown as JobRunnerService,
    );
  });

  it('saves a running history and runs the job in the background', async () => {
    const history = await jobHistoriesService.start(job.id, JobTrigger.MANUAL, user, at);

    expect(jobHistoriesRepository.create).toHaveBeenCalledWith({
      jobId: job.id,
      trigger: JobTrigger.MANUAL,
      taskCount: 2,
      params: { cronExpression: null, runAt: at.toISOString(), logAt: logAt.toISOString(), offsetDay: -2, offsetTime: -1, triggeredBy: user },
    });
    expect(jobRunnerService.run).toHaveBeenCalledWith(job, 'history-1', logAt);
    expect(history).toMatchObject({ id: 'history-1', status: JobHistoryStatus.RUNNING, finishedAt: null });
  });

  it('keeps the schedule that started a run', async () => {
    await jobHistoriesService.start(job.id, JobTrigger.SCHEDULE, null, at, '0 1 * * *');

    expect(jobHistoriesRepository.create).toHaveBeenCalledWith(expect.objectContaining({ params: expect.objectContaining({ cronExpression: '0 1 * * *' }) }));
  });

  it.each([
    ['no manual trigger', null],
    ['a paused manual trigger', { isActive: false }],
  ])('refuses Run on a job with %s', async (_, manualTrigger) => {
    jobsService.findToRun.mockResolvedValue({ ...job, manualTrigger } as unknown as JobToRun);

    await expect(responseOf(jobHistoriesService.start(job.id, JobTrigger.MANUAL, user))).resolves.toEqual({ code: ErrorCode.JOB_MANUAL_RUN_DISABLED });
    await expect(jobHistoriesService.start(job.id, JobTrigger.SCHEDULE, null, at, '0 1 * * *')).resolves.toBeDefined();
  });

  it('refuses a second run of the same job until the first ends', async () => {
    await jobHistoriesService.start(job.id, JobTrigger.SCHEDULE, null);

    await expect(responseOf(jobHistoriesService.start(job.id, JobTrigger.MANUAL, user))).resolves.toEqual({ code: ErrorCode.JOB_ALREADY_RUNNING });

    finishRun();
    await new Promise(setImmediate);
    await expect(jobHistoriesService.start(job.id, JobTrigger.MANUAL, user)).resolves.toBeDefined();
  });

  it('frees the job when the history cannot be saved', async () => {
    jobHistoriesRepository.create.mockRejectedValueOnce(new Error('db down'));

    await expect(jobHistoriesService.start(job.id, JobTrigger.MANUAL, user)).rejects.toThrow('db down');
    await expect(jobHistoriesService.start(job.id, JobTrigger.MANUAL, user)).resolves.toBeDefined();
  });

  it('throws JOB_NOT_FOUND for a missing job', async () => {
    jobsService.findToRun.mockRejectedValue(new NotFoundException({ code: ErrorCode.JOB_NOT_FOUND }));

    await expect(responseOf(jobHistoriesService.start('missing', JobTrigger.MANUAL, user))).resolves.toEqual({ code: ErrorCode.JOB_NOT_FOUND });
    expect(jobHistoriesRepository.create).not.toHaveBeenCalled();
  });

  it('filters on the start time range', async () => {
    jobHistoriesRepository.findPage.mockResolvedValue({ items: [], total: 0 });

    await jobHistoriesService.findPage({ jobId: job.id, from: '2026-11-29T17:00:00.000Z', to: '2026-11-30T17:00:00.000Z', limit: 20, offset: 0 });

    expect(jobHistoriesRepository.findPage).toHaveBeenCalledWith(
      { jobId: job.id, status: undefined, from: new Date('2026-11-29T17:00:00.000Z'), to: new Date('2026-11-30T17:00:00.000Z') },
      20,
      0,
    );
  });

  it('counts the failed tasks', async () => {
    const details = [{ status: JobTaskStatus.FAILED }, { status: JobTaskStatus.COMPLETED }];
    jobHistoriesRepository.findById.mockResolvedValue(record({ status: JobHistoryStatus.PARTIAL, details, finishedAt: at }));

    await expect(jobHistoriesService.findOne('history-1')).resolves.toMatchObject({ failedTaskCount: 1, finishedAt: at.toISOString(), details });
  });

  it('throws JOB_HISTORY_NOT_FOUND for a missing history', async () => {
    jobHistoriesRepository.findById.mockResolvedValue(null);

    await expect(responseOf(jobHistoriesService.findOne('missing'))).resolves.toEqual({ code: ErrorCode.JOB_HISTORY_NOT_FOUND });
  });

  it('fails interrupted runs with JOB_INTERRUPTED', async () => {
    await jobHistoriesService.failInterrupted();

    expect(jobHistoriesRepository.failRunning).toHaveBeenCalledWith({ code: ErrorCode.JOB_INTERRUPTED });
  });
});
