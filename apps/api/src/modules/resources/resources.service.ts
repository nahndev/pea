import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ErrorCode, type ResourceSortField, type ResourceType } from '@tomato/constants';
import type { ResourceSummary, ResourceView } from '@tomato/types';
import { type Resource, Prisma } from '../../generated/client';
import { type Ordering, sortItems } from '../../common/sort/sort';
import { ShareStorageService } from '../files/share-storage.service';
import { resolvePlaceholders } from './log-file-path';
import { CreateResourceDto } from './dto/create-resource.dto';
import { UpdateResourceDto } from './dto/update-resource.dto';
import { ResourcesRepository } from './resources.repository';
import type { ResourceWithTasks } from './resources.types';

const UNIQUE_VIOLATION_CODE = 'P2002';
const FOREIGN_KEY_VIOLATION_CODE = 'P2003';

const SORT_VALUE: Record<ResourceSortField, (resource: ResourceView) => string | number> = {
  name: ({ name }) => name,
  filePattern: ({ filePattern }) => filePattern,
  jobCount: ({ jobCount }) => jobCount,
  updatedAt: ({ updatedAt }) => Date.parse(updatedAt),
};

const hasPrismaCode = (error: unknown, code: string) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;

@Injectable()
export class ResourcesService {
  constructor(
    private readonly resourcesRepository: ResourcesRepository,
    private readonly shareStorageService: ShareStorageService,
  ) {}

  async findAll(ordering: Ordering<ResourceSortField> = []): Promise<ResourceView[]> {
    const resources = await this.resourcesRepository.findAll();
    return sortItems(resources.map((resource) => this.toView(resource)), SORT_VALUE, ordering);
  }

  async findOne(id: string): Promise<ResourceView> {
    return this.toView(await this.findRecord(id));
  }

  async verify(id: string): Promise<void> {
    if (!(await this.resourcesRepository.exists(id))) throw new NotFoundException({ code: ErrorCode.RESOURCE_NOT_FOUND });
  }

  async create(dto: CreateResourceDto): Promise<ResourceView> {
    return this.toView(await this.save(() => this.resourcesRepository.create(dto)));
  }

  async update(id: string, dto: UpdateResourceDto): Promise<ResourceView> {
    await this.findRecord(id);
    return this.toView(await this.save(() => this.resourcesRepository.update(id, dto)));
  }

  async remove(id: string): Promise<void> {
    const resource = await this.findRecord(id);
    if (resource.tasks.length) throw new ConflictException({ code: ErrorCode.RESOURCE_IN_USE });
    try {
      await this.resourcesRepository.delete(id);
    } catch (error) {
      if (hasPrismaCode(error, FOREIGN_KEY_VIOLATION_CODE)) throw new ConflictException({ code: ErrorCode.RESOURCE_IN_USE });
      throw error;
    }
  }

  /** Absolute path of the file at `at`; a relative pattern starts at the shared storage */
  resolvePath({ filePattern, dateFormat, timeFormat }: Pick<Resource, 'filePattern' | 'dateFormat' | 'timeFormat'>, at: Date): string {
    return this.shareStorageService.resolve(resolvePlaceholders(filePattern, { dateFormat, timeFormat }, at));
  }

  toSummary({ id, name, type }: Pick<Resource, 'id' | 'name' | 'type'>): ResourceSummary {
    return { id, name, type: type as ResourceType };
  }

  private async findRecord(id: string): Promise<ResourceWithTasks> {
    const resource = await this.resourcesRepository.findById(id);
    if (!resource) throw new NotFoundException({ code: ErrorCode.RESOURCE_NOT_FOUND });
    return resource;
  }

  private async save(write: () => Promise<ResourceWithTasks>): Promise<ResourceWithTasks> {
    try {
      return await write();
    } catch (error) {
      if (hasPrismaCode(error, UNIQUE_VIOLATION_CODE)) throw new ConflictException({ code: ErrorCode.RESOURCE_ALREADY_EXISTS });
      throw error;
    }
  }

  private toView(record: ResourceWithTasks): ResourceView {
    const { filePattern, dateFormat, timeFormat, tasks, createdAt, updatedAt } = record;
    return {
      ...this.toSummary(record),
      filePattern,
      dateFormat,
      timeFormat,
      jobCount: new Set(tasks.map(({ jobTask }) => jobTask.jobId)).size,
      createdAt: createdAt.toISOString(),
      updatedAt: updatedAt.toISOString(),
    };
  }
}
