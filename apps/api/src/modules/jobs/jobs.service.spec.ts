import { NotFoundException } from '@nestjs/common';
import { AnalysisSchema, ErrorCode, JobTaskType, LogSourceType } from '@tomato/constants';
import { Prisma } from '../../generated/client';
import { AddOnsService } from '../add-ons/add-ons.service';
import { LogSourcesService } from '../log-sources/log-sources.service';
import { ReposService } from '../repos/repos.service';
import type { AnalysisTaskDto } from './dto/analysis-task.dto';
import { JobsRepository } from './jobs.repository';
import { JobsService } from './jobs.service';
import type { JobWithTasks } from './jobs.types';

describe('JobsService', () => {
  const createdAt = new Date('2026-11-01T00:00:00.000Z');
  const repo = { id: 'repo-1', name: 'acme/shop-api', slug: 'acme-shop-api' };
  const logSource = { id: 'source-1', name: 'Slow API', type: LogSourceType.LOCAL_FILE };
  const task: AnalysisTaskDto = {
    type: JobTaskType.ANALYSIS,
    name: 'Slow API',
    logSourceId: logSource.id,
    repoId: repo.id,
    schema: AnalysisSchema.API,
    addOn: 'leaneo',
    title: '{date}',
  };
  const record = (overrides: Partial<JobWithTasks> = {}): JobWithTasks => ({
    id: 'job-1',
    name: 'Leaneo daily',
    cronExpression: '0 1 * * *',
    isActive: true,
    createdAt,
    updatedAt: createdAt,
    tasks: [
      {
        id: 'task-1',
        jobId: 'job-1',
        type: JobTaskType.ANALYSIS,
        name: 'Slow API',
        position: 0,
        analysis: {
          jobTaskId: 'task-1',
          logSourceId: logSource.id,
          repoId: repo.id,
          schema: AnalysisSchema.API,
          addOn: 'leaneo',
          title: '{date}',
          logSource,
          repo,
        },
      },
    ],
    ...overrides,
  });
  const responseOf = async (promise: Promise<unknown>) => ((await promise.catch((e: Error) => e)) as NotFoundException).getResponse();

  let jobsRepository: jest.Mocked<Pick<JobsRepository, 'findAll' | 'findById' | 'create' | 'update' | 'delete'>>;
  let logSourcesService: jest.Mocked<Pick<LogSourcesService, 'verify' | 'toSummary'>>;
  let reposService: jest.Mocked<Pick<ReposService, 'findOne'>>;
  let addOnsService: jest.Mocked<Pick<AddOnsService, 'verify'>>;
  let jobsService: JobsService;

  beforeEach(() => {
    jobsRepository = {
      findAll: jest.fn(),
      findById: jest.fn().mockResolvedValue(record()),
      create: jest.fn().mockResolvedValue(record()),
      update: jest.fn().mockResolvedValue(record()),
      delete: jest.fn(),
    };
    logSourcesService = { verify: jest.fn(), toSummary: jest.fn().mockReturnValue(logSource) };
    reposService = { findOne: jest.fn().mockResolvedValue(repo) };
    addOnsService = { verify: jest.fn() };
    jobsService = new JobsService(
      jobsRepository as unknown as JobsRepository,
      logSourcesService as unknown as LogSourcesService,
      reposService as unknown as ReposService,
      addOnsService as unknown as AddOnsService,
    );
  });

  it('verifies the log source, repo and add-on of each task', async () => {
    const job = await jobsService.create({ name: 'Leaneo daily', cronExpression: '0 1 * * *', tasks: [task] });

    expect(logSourcesService.verify).toHaveBeenCalledWith(logSource.id);
    expect(reposService.findOne).toHaveBeenCalledWith(repo.id);
    expect(addOnsService.verify).toHaveBeenCalledWith('leaneo', AnalysisSchema.API);
    expect(jobsRepository.create).toHaveBeenCalledWith({ name: 'Leaneo daily', cronExpression: '0 1 * * *' }, [
      { type: JobTaskType.ANALYSIS, name: 'Slow API', logSourceId: logSource.id, repoId: repo.id, schema: AnalysisSchema.API, addOn: 'leaneo', title: '{date}' },
    ]);
    expect(job.tasks).toEqual([
      { id: 'task-1', type: JobTaskType.ANALYSIS, name: 'Slow API', position: 0, logSource, repo, schema: AnalysisSchema.API, addOn: 'leaneo', title: '{date}' },
    ]);
  });

  it('saves nothing when a repo is missing', async () => {
    reposService.findOne.mockRejectedValue(new NotFoundException({ code: ErrorCode.REPO_NOT_FOUND }));

    await expect(responseOf(jobsService.create({ name: 'Leaneo daily', cronExpression: '0 1 * * *', tasks: [task] }))).resolves.toEqual({
      code: ErrorCode.REPO_NOT_FOUND,
    });
    expect(jobsRepository.create).not.toHaveBeenCalled();
  });

  it('keeps the tasks when the update has none', async () => {
    await jobsService.update('job-1', { isActive: false });

    expect(jobsRepository.update).toHaveBeenCalledWith('job-1', { isActive: false }, undefined);
  });

  it('maps a duplicated name to JOB_ALREADY_EXISTS', async () => {
    jobsRepository.create.mockRejectedValue(new Prisma.PrismaClientKnownRequestError('failed', { code: 'P2002', clientVersion: 'test' }));

    await expect(responseOf(jobsService.create({ name: 'Leaneo daily', cronExpression: '0 1 * * *', tasks: [task] }))).resolves.toEqual({
      code: ErrorCode.JOB_ALREADY_EXISTS,
    });
  });

  it('throws JOB_NOT_FOUND for a missing job', async () => {
    jobsRepository.findById.mockResolvedValue(null);

    await expect(responseOf(jobsService.remove('missing'))).resolves.toEqual({ code: ErrorCode.JOB_NOT_FOUND });
  });
});
