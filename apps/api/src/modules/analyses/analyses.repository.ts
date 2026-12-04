import { Injectable } from '@nestjs/common';
import { AnalysisResultStatus, type AnalysisSchema, type AnalysisSortField } from '@tomato/constants';
import { Prisma, type Analysis } from '../../generated/client';
import { type Ordering, orderByIds, toSqlOrderBy } from '../../common/sort/sort';
import type { StoredFile } from '../files/upload-storage.service';
import { PrismaService } from '../../prisma/prisma.service';
import { SUBJECT_SELECT } from '../subjects/subject';
import {
  ANALYSIS_DATA_INCLUDE,
  LATEST_RESULT_INCLUDE,
  LATEST_RESULT_ORDER_BY,
  type AnalysisDetailRecord,
  type AnalysisTrendRecord,
  type MetricTrendPick,
  type AnalysisWithData,
  type AnalysisWithLatestResult,
} from './analyses.types';

const ORDER_BY: Record<AnalysisSortField, Prisma.Sql> = {
  title: Prisma.sql`a.title`,
  createdAt: Prisma.sql`a.created_at`,
  status: Prisma.sql`array_position(${Object.values(AnalysisResultStatus)}::text[], r.status::text)`,
  issueCount: Prisma.sql`r.issue_count`,
};

export interface CreateAnalysisData {
  repoId: string;
  schema: AnalysisSchema;
  title: string;
  file: StoredFile;
}

@Injectable()
export class AnalysesRepository {
  constructor(private readonly prismaService: PrismaService) {}

  create(data: CreateAnalysisData): Promise<Analysis> {
    return this.prismaService.analysis.create({ data: this.toCreateInput(data) });
  }

  /** Inserts all analyses in one transaction */
  createMany(items: CreateAnalysisData[]): Promise<Analysis[]> {
    return this.prismaService.$transaction(
      items.map((data) => this.prismaService.analysis.create({ data: this.toCreateInput(data) })),
    );
  }

  /** Results, issues and metric results cascade; returns the uploaded files to remove */
  delete(id: string): Promise<{ path: string }[]> {
    return this.prismaService.$transaction(async (tx) => {
      const files = await tx.apiAnalysisData.findMany({ where: { analysisId: id }, select: { path: true } });
      await tx.analysis.delete({ where: { id } });
      return files;
    });
  }

  findById(id: string): Promise<AnalysisWithData | null> {
    return this.prismaService.analysis.findUnique({ where: { id }, include: ANALYSIS_DATA_INCLUDE });
  }

  findDetailById(id: string): Promise<AnalysisDetailRecord | null> {
    return this.prismaService.analysis.findUnique({
      where: { id },
      include: { ...LATEST_RESULT_INCLUDE, ...ANALYSIS_DATA_INCLUDE, repo: true },
    });
  }

  async findPageByRepo(
    repoId: string,
    schema: AnalysisSchema,
    limit: number,
    offset: number,
    ordering: Ordering<AnalysisSortField> = [],
  ): Promise<{ items: AnalysisWithLatestResult[]; total: number }> {
    const orderBy = toSqlOrderBy(ordering, ORDER_BY);
    const [rows, total] = await this.prismaService.$transaction([
      this.prismaService.$queryRaw<{ id: string }[]>`
        SELECT a.id
        FROM analyses a
        LEFT JOIN LATERAL (
          SELECT status, issue_count FROM analysis_results
          WHERE analysis_id = a.id
          ORDER BY created_at DESC, id DESC
          LIMIT 1
        ) r ON TRUE
        WHERE a.repo_id = ${repoId}::uuid AND a.schema = ${schema}
        ORDER BY ${orderBy} a.created_at DESC, a.id DESC
        LIMIT ${limit} OFFSET ${offset}`,
      this.prismaService.analysis.count({ where: { repoId, schema } }),
    ]);
    const ids = rows.map(({ id }) => id);
    const items = await this.prismaService.analysis.findMany({ where: { id: { in: ids } }, include: LATEST_RESULT_INCLUDE });
    return { items: orderByIds(ids, items), total };
  }

  countBySchema(repoId: string) {
    return this.prismaService.analysis.groupBy({ by: ['schema'], where: { repoId }, _count: { _all: true } });
  }

  findRecentByRepo(
    repoId: string,
    schema: AnalysisSchema,
    limit: number,
    picks: MetricTrendPick[],
  ): Promise<AnalysisTrendRecord[]> {
    const where: Prisma.MetricResultWhereInput = picks.length
      ? { OR: picks }
      : { subjectUuid: null, metric: { isTrend: true } };
    return this.prismaService.analysis.findMany({
      where: { repoId, schema },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit,
      select: {
        id: true,
        createdAt: true,
        title: true,
        results: {
          orderBy: LATEST_RESULT_ORDER_BY,
          take: 1,
          select: {
            metricResults: {
              where,
              select: {
                value: true,
                subject: { select: SUBJECT_SELECT },
                metric: { select: { id: true, type: true, unit: true, description: true } },
              },
            },
          },
        },
      },
    });
  }

  private toCreateInput({ repoId, schema, title, file }: CreateAnalysisData): Prisma.AnalysisUncheckedCreateInput {
    return {
      repoId,
      schema,
      title,
      apiData: { create: file },
    };
  }
}
