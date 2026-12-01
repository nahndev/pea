import { NotFoundException } from '@nestjs/common';
import type { EventEmitter2 } from '@nestjs/event-emitter';
import { AnalysisSchema, ErrorCode, JobEvent, JobTaskType, JobTriggerType, ResourceType } from '@tomato/constants';
import { Prisma } from '../../generated/client';
import { AddOnsService } from '../add-ons/add-ons.service';
import { ResourcesService } from '../resources/resources.service';
import { ReposService } from '../repos/repos.service';
import type { AnalysisTaskDto } from './dto/analysis-task.dto';
import { JobsRepository } from './jobs.repository';
import { JobsService } from './jobs.service';
import type { JobWithTasks } from './jobs.types';

describe('JobsService', () => {
  const createdAt = new Date('2026-11-01T00:00:00.000Z');
  const repo = { id: 'repo-1', name: 'acme/shop-api', slug: 'acme-shop-api' };
  const resource = { id: 'source-1', name: 'Slow API', type: ResourceType.LOCAL_FILE };
  const task: AnalysisTaskDto = {
    type: JobTaskType.ANALYSIS,
    name: 'Slow API',
    resourceId: resource.id,
    repoId: repo.id,
    schema: AnalysisSchema.API,
    addOn: 'leaneo',
    title: '{date}',
  };
  const record = (overrides: Partial<JobWithTasks> = {}): JobWithTasks => ({
    id: 'job-1',
    name: 'Leaneo daily',
    offsetDay: -1,
    offsetTime: 0,
    cronTriggers: [
      { id: 'cron-1', jobId: 'job-1', cronExpression: '0 1 * * *', isActive: true },
      { id: 'cron-2', jobId: 'job-1', cronExpression: '0 13 * * *', isActive: false },
    ],
    manualTrigger: { jobId: 'job-1', isActive: true },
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
          resourceId: resource.id,
          repoId: repo.id,
          schema: AnalysisSchema.API,
          addOn: 'leaneo',
          title: '{date}',
          resource,
          repo,
        },
      },
    ],
    ...overrides,
  });
  const CRON = { type: JobTriggerType.CRON, cronExpression: '0 1 * * *' };
  const MANUAL = { type: JobTriggerType.MANUAL };
  const responseOf = async (promise: Promise<unknown>) => ((await promise.catch((e: Error) => e)) as NotFoundException).getResponse();

  let jobsRepository: jest.Mocked<Pick<JobsRepository, 'findAll' | 'findById' | 'findToRun' | 'create' | 'update' | 'delete'>>;
  let resourcesService: jest.Mocked<Pick<ResourcesService, 'verify' | 'toSummary'>>;
  let reposService: jest.Mocked<Pick<ReposService, 'findOne'>>;
  let addOnsService: jest.Mocked<Pick<AddOnsService, 'verify'>>;
  let eventEmitter: jest.Mocked<Pick<EventEmitter2, 'emit'>>;
  let jobsService: JobsService;

  beforeEach(() => {
    jobsRepository = {
      findAll: jest.fn(),
      findById: jest.fn().mockResolvedValue(record()),
      findToRun: jest.fn(),
      create: jest.fn().mockResolvedValue(record()),
      update: jest.fn().mockResolvedValue(record()),
      delete: jest.fn(),
    };
    resourcesService = { verify: jest.fn(), toSummary: jest.fn().mockReturnValue(resource) };
    reposService = { findOne: jest.fn().mockResolvedValue(repo) };
    addOnsService = { verify: jest.fn() };
    eventEmitter = { emit: jest.fn() };
    jobsService = new JobsService(
      jobsRepository as unknown as JobsRepository,
      resourcesService as unknown as ResourcesService,
      reposService as unknown as ReposService,
      addOnsService as unknown as AddOnsService,
      eventEmitter as unknown as EventEmitter2,
    );
  });

  it('verifies the resource, repo and add-on of each task', async () => {
    const job = await jobsService.create({ name: 'Leaneo daily', triggers: [CRON], tasks: [task] });

    expect(resourcesService.verify).toHaveBeenCalledWith(resource.id);
    expect(reposService.findOne).toHaveBeenCalledWith(repo.id);
    expect(addOnsService.verify).toHaveBeenCalledWith('leaneo', AnalysisSchema.API);
    expect(jobsRepository.create).toHaveBeenCalledWith({ name: 'Leaneo daily' }, { crons: [{ cronExpression: '0 1 * * *', isActive: true }], manual: null }, [
      { type: JobTaskType.ANALYSIS, name: 'Slow API', resourceId: resource.id, repoId: repo.id, schema: AnalysisSchema.API, addOn: 'leaneo', title: '{date}' },
    ]);
    expect(job.tasks).toEqual([
      { id: 'task-1', type: JobTaskType.ANALYSIS, name: 'Slow API', position: 0, resource, repo, schema: AnalysisSchema.API, addOn: 'leaneo', title: '{date}' },
    ]);
  });

  it('saves several cron triggers and one manual trigger with the offsets', async () => {
    await jobsService.create({
      name: 'Leaneo daily',
      offsetDay: -1,
      offsetTime: 0,
      triggers: [CRON, { ...CRON, cronExpression: '0 13 * * *', isActive: false }, { ...MANUAL, isActive: false }],
      tasks: [task],
    });

    expect(jobsRepository.create).toHaveBeenCalledWith(
      { name: 'Leaneo daily', offsetDay: -1, offsetTime: 0 },
      {
        crons: [
          { cronExpression: '0 1 * * *', isActive: true },
          { cronExpression: '0 13 * * *', isActive: false },
        ],
        manual: { isActive: false },
      },
      expect.any(Array),
    );
  });

  it.each([
    ['two manual triggers', [MANUAL, MANUAL]],
    ['the same cron twice', [CRON, CRON]],
  ])('rejects %s with JOB_TRIGGER_DUPLICATED', async (_, triggers) => {
    await expect(responseOf(jobsService.create({ name: 'Leaneo daily', triggers, tasks: [task] }))).resolves.toEqual({ code: ErrorCode.JOB_TRIGGER_DUPLICATED });
    expect(jobsRepository.create).not.toHaveBeenCalled();
  });

  it('lists the manual trigger first, then the cron triggers', async () => {
    await expect(jobsService.findOne('job-1')).resolves.toMatchObject({
      offsetDay: -1,
      offsetTime: 0,
      triggers: [
        { type: JobTriggerType.MANUAL, isActive: true },
        { type: JobTriggerType.CRON, cronExpression: '0 1 * * *', isActive: true },
        { type: JobTriggerType.CRON, cronExpression: '0 13 * * *', isActive: false },
      ],
    });
  });

  it('emits the saved job so the scheduler picks it up', async () => {
    const job = await jobsService.update('job-1', { triggers: [{ ...CRON, cronExpression: '0 2 * * *' }] });

    expect(eventEmitter.emit).toHaveBeenCalledWith(JobEvent.SAVED, job);
  });

  it('emits the deleted job id', async () => {
    await jobsService.remove('job-1');

    expect(eventEmitter.emit).toHaveBeenCalledWith(JobEvent.DELETED, { id: 'job-1' });
  });

  it('saves nothing when a repo is missing', async () => {
    reposService.findOne.mockRejectedValue(new NotFoundException({ code: ErrorCode.REPO_NOT_FOUND }));

    await expect(responseOf(jobsService.create({ name: 'Leaneo daily', triggers: [CRON], tasks: [task] }))).resolves.toEqual({
      code: ErrorCode.REPO_NOT_FOUND,
    });
    expect(jobsRepository.create).not.toHaveBeenCalled();
  });

  it('keeps the triggers and tasks when the update has none', async () => {
    await jobsService.update('job-1', { offsetDay: -2 });

    expect(jobsRepository.update).toHaveBeenCalledWith('job-1', { offsetDay: -2 }, undefined, undefined);
  });

  it('maps a duplicated name to JOB_ALREADY_EXISTS', async () => {
    jobsRepository.create.mockRejectedValue(new Prisma.PrismaClientKnownRequestError('failed', { code: 'P2002', clientVersion: 'test' }));

    await expect(responseOf(jobsService.create({ name: 'Leaneo daily', triggers: [CRON], tasks: [task] }))).resolves.toEqual({
      code: ErrorCode.JOB_ALREADY_EXISTS,
    });
  });

  it('throws JOB_NOT_FOUND for a missing job', async () => {
    jobsRepository.findById.mockResolvedValue(null);

    await expect(responseOf(jobsService.remove('missing'))).resolves.toEqual({ code: ErrorCode.JOB_NOT_FOUND });
  });
});
