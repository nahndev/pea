import { Injectable } from '@nestjs/common';
import { JobHistoryStatus } from '@tomato/constants';
import type { JobHistoryError } from '@tomato/types';
import { Prisma } from '../../generated/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  type CreateJobHistoryData,
  JOB_HISTORY_INCLUDE,
  JOB_HISTORY_LIST_OMIT,
  type JobHistoryFilter,
  type JobHistoryListRecord,
  type JobHistoryRecord,
  type JobRunState,
} from './job-histories.types';

const toJson = (value: unknown) => value as Prisma.InputJsonValue;

const toStateData = ({ details, logs, errors }: JobRunState) => ({ details: toJson(details), logs: toJson(logs), errors: toJson(errors) });

@Injectable()
export class JobHistoriesRepository {
  constructor(private readonly prismaService: PrismaService) {}

  create({ params, ...data }: CreateJobHistoryData): Promise<JobHistoryRecord> {
    return this.prismaService.jobHistory.create({ data: { ...data, params: toJson(params) }, include: JOB_HISTORY_INCLUDE });
  }

  findById(id: string): Promise<JobHistoryRecord | null> {
    return this.prismaService.jobHistory.findUnique({ where: { id }, include: JOB_HISTORY_INCLUDE });
  }

  async findPage({ jobId, status, from, to }: JobHistoryFilter, limit: number, offset: number): Promise<{ items: JobHistoryListRecord[]; total: number }> {
    const where: Prisma.JobHistoryWhereInput = { jobId, status, startedAt: from || to ? { gte: from, lt: to } : undefined };
    const [items, total] = await this.prismaService.$transaction([
      this.prismaService.jobHistory.findMany({
        where,
        orderBy: [{ startedAt: 'desc' }, { id: 'desc' }],
        take: limit,
        skip: offset,
        include: JOB_HISTORY_INCLUDE,
        omit: JOB_HISTORY_LIST_OMIT,
      }),
      this.prismaService.jobHistory.count({ where }),
    ]);
    return { items, total };
  }

  async saveProgress(id: string, state: JobRunState): Promise<void> {
    await this.prismaService.jobHistory.update({ where: { id }, data: toStateData(state) });
  }

  async finish(id: string, status: JobHistoryStatus, state: JobRunState): Promise<void> {
    await this.prismaService.jobHistory.update({ where: { id }, data: { ...toStateData(state), status, finishedAt: new Date() } });
  }

  /** Fails every running history, keeping what it wrote; returns their count */
  failRunning(error: JobHistoryError): Promise<number> {
    return this.prismaService.$executeRaw`
      UPDATE job_histories
      SET status = ${JobHistoryStatus.FAILED}, finished_at = now(), errors = errors || ${JSON.stringify([error])}::jsonb
      WHERE status = ${JobHistoryStatus.RUNNING}`;
  }
}
