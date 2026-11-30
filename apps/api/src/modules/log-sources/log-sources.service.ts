import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ErrorCode, type LogSourceSortField, type LogSourceType } from '@tomato/constants';
import type { LogSourceSummary, LogSourceView } from '@tomato/types';
import { type LogSource, Prisma } from '../../generated/client';
import { type Ordering, sortItems } from '../../common/sort/sort';
import { ShareStorageService } from '../files/share-storage.service';
import { resolvePlaceholders } from './log-file-path';
import { CreateLogSourceDto } from './dto/create-log-source.dto';
import { UpdateLogSourceDto } from './dto/update-log-source.dto';
import { LogSourcesRepository } from './log-sources.repository';
import type { LogSourceWithTasks } from './log-sources.types';

const UNIQUE_VIOLATION_CODE = 'P2002';
const FOREIGN_KEY_VIOLATION_CODE = 'P2003';

const SORT_VALUE: Record<LogSourceSortField, (logSource: LogSourceView) => string | number> = {
  name: ({ name }) => name,
  filePattern: ({ filePattern }) => filePattern,
  jobCount: ({ jobCount }) => jobCount,
  updatedAt: ({ updatedAt }) => Date.parse(updatedAt),
};

const hasPrismaCode = (error: unknown, code: string) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;

@Injectable()
export class LogSourcesService {
  constructor(
    private readonly logSourcesRepository: LogSourcesRepository,
    private readonly shareStorageService: ShareStorageService,
  ) {}

  async findAll(ordering: Ordering<LogSourceSortField> = []): Promise<LogSourceView[]> {
    const logSources = await this.logSourcesRepository.findAll();
    return sortItems(logSources.map((logSource) => this.toView(logSource)), SORT_VALUE, ordering);
  }

  async findOne(id: string): Promise<LogSourceView> {
    return this.toView(await this.findRecord(id));
  }

  async verify(id: string): Promise<void> {
    if (!(await this.logSourcesRepository.exists(id))) throw new NotFoundException({ code: ErrorCode.LOG_SOURCE_NOT_FOUND });
  }

  async create(dto: CreateLogSourceDto): Promise<LogSourceView> {
    return this.toView(await this.save(() => this.logSourcesRepository.create(dto)));
  }

  async update(id: string, dto: UpdateLogSourceDto): Promise<LogSourceView> {
    await this.findRecord(id);
    return this.toView(await this.save(() => this.logSourcesRepository.update(id, dto)));
  }

  async remove(id: string): Promise<void> {
    const logSource = await this.findRecord(id);
    if (logSource.tasks.length) throw new ConflictException({ code: ErrorCode.LOG_SOURCE_IN_USE });
    try {
      await this.logSourcesRepository.delete(id);
    } catch (error) {
      if (hasPrismaCode(error, FOREIGN_KEY_VIOLATION_CODE)) throw new ConflictException({ code: ErrorCode.LOG_SOURCE_IN_USE });
      throw error;
    }
  }

  /** Absolute path of the file at `at`; a relative pattern starts at the shared storage */
  resolvePath({ filePattern, dateFormat, timeFormat }: Pick<LogSource, 'filePattern' | 'dateFormat' | 'timeFormat'>, at: Date): string {
    return this.shareStorageService.resolve(resolvePlaceholders(filePattern, { dateFormat, timeFormat }, at));
  }

  toSummary({ id, name, type }: Pick<LogSource, 'id' | 'name' | 'type'>): LogSourceSummary {
    return { id, name, type: type as LogSourceType };
  }

  private async findRecord(id: string): Promise<LogSourceWithTasks> {
    const logSource = await this.logSourcesRepository.findById(id);
    if (!logSource) throw new NotFoundException({ code: ErrorCode.LOG_SOURCE_NOT_FOUND });
    return logSource;
  }

  private async save(write: () => Promise<LogSourceWithTasks>): Promise<LogSourceWithTasks> {
    try {
      return await write();
    } catch (error) {
      if (hasPrismaCode(error, UNIQUE_VIOLATION_CODE)) throw new ConflictException({ code: ErrorCode.LOG_SOURCE_ALREADY_EXISTS });
      throw error;
    }
  }

  private toView(record: LogSourceWithTasks): LogSourceView {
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
