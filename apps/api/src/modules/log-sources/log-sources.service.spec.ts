import { ConflictException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '@tomato/config';
import { ShareStorageService } from '../files/share-storage.service';
import { ErrorCode, LogSourceSortField, LogSourceType, SortOrder } from '@tomato/constants';
import { Prisma } from '../../generated/client';
import { LogSourcesRepository } from './log-sources.repository';
import { LogSourcesService } from './log-sources.service';
import type { LogSourceWithTasks } from './log-sources.types';

describe('LogSourcesService', () => {
  const createdAt = new Date('2026-11-01T00:00:00.000Z');
  const record = (overrides: Partial<LogSourceWithTasks> = {}): LogSourceWithTasks => ({
    id: 'source-1',
    name: 'Frontend performance',
    type: LogSourceType.LOCAL_FILE,
    filePattern: '/var/log/frontend_performance/prod-{date}.log',
    dateFormat: 'Y-m-d',
    timeFormat: 'H-i-s',
    createdAt,
    updatedAt: createdAt,
    tasks: [],
    ...overrides,
  });
  const usedBy = (...jobIds: string[]) => jobIds.map((jobId) => ({ jobTask: { jobId } }));
  const prismaError = (code: string) => new Prisma.PrismaClientKnownRequestError('failed', { code, clientVersion: 'test' });
  const responseOf = async (promise: Promise<unknown>) => ((await promise.catch((e: Error) => e)) as ConflictException).getResponse();

  let logSourcesRepository: jest.Mocked<Pick<LogSourcesRepository, 'findAll' | 'findById' | 'exists' | 'create' | 'update' | 'delete'>>;
  let logSourcesService: LogSourcesService;

  beforeEach(() => {
    logSourcesRepository = {
      findAll: jest.fn(),
      findById: jest.fn().mockResolvedValue(record()),
      exists: jest.fn().mockResolvedValue(true),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    const shareStorageService = new ShareStorageService({ get: () => '/storage' } as unknown as ConfigService<Env, true>);
    logSourcesService = new LogSourcesService(logSourcesRepository as unknown as LogSourcesRepository, shareStorageService);
  });

  it('counts distinct jobs and sorts by them', async () => {
    logSourcesRepository.findAll.mockResolvedValue([record({ id: 'a', tasks: usedBy('job-1') }), record({ id: 'b', tasks: usedBy('job-1', 'job-2', 'job-2') })]);

    const logSources = await logSourcesService.findAll([{ field: LogSourceSortField.JOB_COUNT, order: SortOrder.DESC }]);

    expect(logSources.map(({ id, jobCount }) => [id, jobCount])).toEqual([
      ['b', 2],
      ['a', 1],
    ]);
  });

  it('maps a duplicated name to LOG_SOURCE_ALREADY_EXISTS', async () => {
    logSourcesRepository.create.mockRejectedValue(prismaError('P2002'));

    await expect(
      responseOf(logSourcesService.create({ name: 'Frontend performance', type: LogSourceType.LOCAL_FILE, filePattern: '/var/log/a.log' })),
    ).resolves.toEqual({ code: ErrorCode.LOG_SOURCE_ALREADY_EXISTS });
  });

  it('refuses to delete a log source used by a job', async () => {
    logSourcesRepository.findById.mockResolvedValue(record({ tasks: usedBy('job-1') }));

    await expect(responseOf(logSourcesService.remove('source-1'))).resolves.toEqual({ code: ErrorCode.LOG_SOURCE_IN_USE });
    expect(logSourcesRepository.delete).not.toHaveBeenCalled();
  });

  it('maps a task added while deleting to LOG_SOURCE_IN_USE', async () => {
    logSourcesRepository.delete.mockRejectedValue(prismaError('P2003'));

    await expect(responseOf(logSourcesService.remove('source-1'))).resolves.toEqual({ code: ErrorCode.LOG_SOURCE_IN_USE });
  });

  it('throws LOG_SOURCE_NOT_FOUND for a missing log source', async () => {
    logSourcesRepository.exists.mockResolvedValue(false);

    await expect(responseOf(logSourcesService.verify('missing'))).resolves.toEqual({ code: ErrorCode.LOG_SOURCE_NOT_FOUND });
  });

  it('resolves the file pattern at a date in the shared storage', () => {
    const path = logSourcesService.resolvePath(
      { filePattern: 'logs/prod-{date}_{time}.log', dateFormat: 'Y-m-d', timeFormat: 'H-i-s' },
      new Date(2026, 10, 30, 1, 2, 3),
    );

    expect(path).toBe('/storage/logs/prod-2026-11-30_01-02-03.log');
  });
});
