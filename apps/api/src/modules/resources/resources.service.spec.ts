import { ConflictException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '@tomato/config';
import { ShareStorageService } from '../files/share-storage.service';
import { ErrorCode, ResourceSortField, ResourceType, SortOrder } from '@tomato/constants';
import { Prisma } from '../../generated/client';
import { ResourcesRepository } from './resources.repository';
import { ResourcesService } from './resources.service';
import type { ResourceWithTasks } from './resources.types';

describe('ResourcesService', () => {
  const createdAt = new Date('2026-11-01T00:00:00.000Z');
  const record = (overrides: Partial<ResourceWithTasks> = {}): ResourceWithTasks => ({
    id: 'source-1',
    name: 'Frontend performance',
    type: ResourceType.LOCAL_FILE,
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

  let resourcesRepository: jest.Mocked<Pick<ResourcesRepository, 'findAll' | 'findById' | 'exists' | 'create' | 'update' | 'delete'>>;
  let resourcesService: ResourcesService;

  beforeEach(() => {
    resourcesRepository = {
      findAll: jest.fn(),
      findById: jest.fn().mockResolvedValue(record()),
      exists: jest.fn().mockResolvedValue(true),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };
    const shareStorageService = new ShareStorageService({ get: () => '/storage' } as unknown as ConfigService<Env, true>);
    resourcesService = new ResourcesService(resourcesRepository as unknown as ResourcesRepository, shareStorageService);
  });

  it('counts distinct jobs and sorts by them', async () => {
    resourcesRepository.findAll.mockResolvedValue([record({ id: 'a', tasks: usedBy('job-1') }), record({ id: 'b', tasks: usedBy('job-1', 'job-2', 'job-2') })]);

    const resources = await resourcesService.findAll([{ field: ResourceSortField.JOB_COUNT, order: SortOrder.DESC }]);

    expect(resources.map(({ id, jobCount }) => [id, jobCount])).toEqual([
      ['b', 2],
      ['a', 1],
    ]);
  });

  it('maps a duplicated name to RESOURCE_ALREADY_EXISTS', async () => {
    resourcesRepository.create.mockRejectedValue(prismaError('P2002'));

    await expect(
      responseOf(resourcesService.create({ name: 'Frontend performance', type: ResourceType.LOCAL_FILE, filePattern: '/var/log/a.log' })),
    ).resolves.toEqual({ code: ErrorCode.RESOURCE_ALREADY_EXISTS });
  });

  it('refuses to delete a resource used by a job', async () => {
    resourcesRepository.findById.mockResolvedValue(record({ tasks: usedBy('job-1') }));

    await expect(responseOf(resourcesService.remove('source-1'))).resolves.toEqual({ code: ErrorCode.RESOURCE_IN_USE });
    expect(resourcesRepository.delete).not.toHaveBeenCalled();
  });

  it('maps a task added while deleting to RESOURCE_IN_USE', async () => {
    resourcesRepository.delete.mockRejectedValue(prismaError('P2003'));

    await expect(responseOf(resourcesService.remove('source-1'))).resolves.toEqual({ code: ErrorCode.RESOURCE_IN_USE });
  });

  it('throws RESOURCE_NOT_FOUND for a missing resource', async () => {
    resourcesRepository.exists.mockResolvedValue(false);

    await expect(responseOf(resourcesService.verify('missing'))).resolves.toEqual({ code: ErrorCode.RESOURCE_NOT_FOUND });
  });

  it('resolves the file pattern at a date in the shared storage', () => {
    const path = resourcesService.resolvePath(
      { filePattern: 'logs/prod-{date}_{time}.log', dateFormat: 'Y-m-d', timeFormat: 'H-i-s' },
      new Date(2026, 10, 30, 1, 2, 3),
    );

    expect(path).toBe('/storage/logs/prod-2026-11-30_01-02-03.log');
  });
});
