import { Injectable } from '@nestjs/common';
import {
  AnalysisResultStatus,
  MetricEvaluationStatus,
  type MetricHistorySortField,
  type MetricResultSortField,
  type SortOrder,
} from '@tomato/constants';
import type { MetricResult, Prisma } from '../../generated/client';
import { type Ordering, toPrismaOrderBy } from '../../common/sort/sort';
import { PrismaService } from '../../prisma/prisma.service';
import { SUBJECT_SELECT } from '../subjects/subject';
import { linkedToDimensions } from '../dimensions/dimension-filters';
import type { DimensionLink } from '../dimensions/dimensions.types';

const DETAILS_INCLUDE = {
  metric: true,
  subject: { select: SUBJECT_SELECT },
  evaluations: { orderBy: { id: 'asc' } },
  dimensions: { include: { dimension: true } },
} satisfies Prisma.MetricResultInclude;

export type MetricResultWithDetails = Prisma.MetricResultGetPayload<{ include: typeof DETAILS_INCLUDE }>;

const HISTORY_INCLUDE = {
  subject: { select: SUBJECT_SELECT },
  dimensions: { include: { dimension: true } },
  evaluations: { orderBy: { id: 'asc' } },
  analysisResult: { include: { analysis: { include: { repo: true } } } },
} satisfies Prisma.MetricResultInclude;

export type MetricResultHistory = Prisma.MetricResultGetPayload<{ include: typeof HISTORY_INCLUDE }>;

const SUMMARY_SELECT = {
  value: true,
  metric: { select: { id: true, type: true, unit: true } },
  evaluations: { select: { status: true, aggregate: true, operator: true, threshold: true }, orderBy: { id: 'asc' } },
} satisfies Prisma.MetricResultSelect;

export type MetricResultSummarySource = Prisma.MetricResultGetPayload<{ select: typeof SUMMARY_SELECT }>;

type MetricResultOrderBy = Prisma.MetricResultOrderByWithRelationInput;

const RESULT_ORDER_BY: Record<MetricResultSortField, (order: SortOrder) => MetricResultOrderBy> = {
  metric: (order) => ({ metric: { type: order } }),
  subject: (order) => ({ subject: { description: order } }),
  value: (order) => ({ value: order }),
  unit: (order) => ({ metric: { unit: order } }),
};

const HISTORY_ORDER_BY: Record<MetricHistorySortField, (order: SortOrder) => MetricResultOrderBy> = {
  analysis: (order) => ({ analysisResult: { analysis: { title: order } } }),
  repo: (order) => ({ analysisResult: { analysis: { repo: { name: order } } } }),
  subject: (order) => ({ subject: { description: order } }),
  value: (order) => ({ value: order }),
  createdAt: (order) => ({ createdAt: order }),
};

export interface MetricResultSource {
  metricId: string;
  subjectUuid: string | null;
  value: number;
  dimensions: DimensionLink[];
}

@Injectable()
export class MetricResultsRepository {
  constructor(private readonly prismaService: PrismaService) {}

  async createMany(analysisResultId: string, items: MetricResultSource[]): Promise<number> {
    return this.prismaService.$transaction(async (transaction) => {
      const results = await transaction.metricResult.createManyAndReturn({
        data: items.map(({ dimensions: _, ...item }) => ({ ...item, analysisResultId })),
        select: { id: true },
      });
      const links = results.flatMap(({ id }, index) =>
        items[index].dimensions.map(({ dimensionId, count, measure }) => ({ metricResultId: id, dimensionId, count, measure })),
      );
      if (links.length) await transaction.metricResultDimension.createMany({ data: links });
      return results.length;
    });
  }

  findByAnalysisResult(analysisResultId: string): Promise<MetricResult[]> {
    return this.prismaService.metricResult.findMany({ where: { analysisResultId }, orderBy: { id: 'asc' } });
  }

  findPassedHistory(filter: {
    analysisId: string;
    excludeAnalysisResultId: string;
    metricId: string;
    excludeConditionId: string;
  }): Promise<Pick<MetricResult, 'subjectUuid' | 'value'>[]> {
    return this.prismaService.metricResult.findMany({
      where: {
        metricId: filter.metricId,
        analysisResult: {
          analysisId: filter.analysisId,
          id: { not: filter.excludeAnalysisResultId },
          status: AnalysisResultStatus.COMPLETED,
        },
        evaluations: {
          none: { status: MetricEvaluationStatus.FAILED, metricConditionId: { not: filter.excludeConditionId } },
        },
      },
      select: { subjectUuid: true, value: true },
    });
  }

  async findHistoryByMetric(
    metricId: string,
    limit: number,
    offset: number,
    ordering: Ordering<MetricHistorySortField> = [],
  ): Promise<{ items: MetricResultHistory[]; total: number }> {
    const where: Prisma.MetricResultWhereInput = { metricId };
    const defaultOrderBy: MetricResultOrderBy[] = [{ createdAt: 'desc' }, { id: 'desc' }];
    const [items, total] = await this.prismaService.$transaction([
      this.prismaService.metricResult.findMany({
        where,
        include: HISTORY_INCLUDE,
        orderBy: [...toPrismaOrderBy(ordering, HISTORY_ORDER_BY), ...defaultOrderBy],
        take: limit,
        skip: offset,
      }),
      this.prismaService.metricResult.count({ where }),
    ]);
    return { items, total };
  }

  async findDetailedPage(
    analysisResultId: string,
    filters: { metricType?: string; subjectUuid?: string; dimensionIds?: string[] },
    limit: number,
    offset: number,
    ordering: Ordering<MetricResultSortField> = [],
  ): Promise<{ items: MetricResultWithDetails[]; total: number }> {
    const where: Prisma.MetricResultWhereInput = {
      analysisResultId,
      metric: filters.metricType ? { type: filters.metricType } : undefined,
      ...(filters.subjectUuid ? { OR: [{ subjectUuid: filters.subjectUuid }, { subject: { parts: { some: { partUuid: filters.subjectUuid } } } }] } : {}),
      ...linkedToDimensions(filters.dimensionIds),
    };
    const defaultOrderBy: MetricResultOrderBy[] = [{ metric: { type: 'asc' } }, { subject: { description: 'asc' } }, { id: 'asc' }];
    const [items, total] = await this.prismaService.$transaction([
      this.prismaService.metricResult.findMany({
        where,
        orderBy: [...toPrismaOrderBy(ordering, RESULT_ORDER_BY), ...defaultOrderBy],
        include: DETAILS_INCLUDE,
        take: limit,
        skip: offset,
      }),
      this.prismaService.metricResult.count({ where }),
    ]);
    return { items, total };
  }

  /** Results of the metrics shown as cards, in metric order */
  findCardSources(analysisResultId: string): Promise<MetricResultSummarySource[]> {
    return this.prismaService.metricResult.findMany({
      where: { analysisResultId, metric: { isCard: true } },
      orderBy: { metric: { id: 'asc' } },
      select: SUMMARY_SELECT,
    });
  }

  /** Log lines per dimension over the metric results of an analysis result */
  async sumDimensions(analysisResultId: string): Promise<{ dimensionId: string; count: number }[]> {
    const groups = await this.prismaService.metricResultDimension.groupBy({ by: ['dimensionId'], where: { metricResult: { analysisResultId } }, _sum: { count: true } });
    return groups.map(({ dimensionId, _sum }) => ({ dimensionId, count: _sum.count ?? 0 }));
  }
}
