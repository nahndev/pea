import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { type AnalysisSchema, ErrorCode, type MetricConditionAggregate, type MetricConditionOperator, type MetricEvaluationStatus, type MetricHistorySortField, type MetricResultSortField, type MetricSortField, type MetricType, type MetricUnit, SUBJECT_METRIC_TYPES } from '@tomato/constants';
import type { MetricEvaluationView, MetricHistoryItemView, MetricResultFilterOptions, MetricResultView, MetricSummaryView, MetricView, Paginated, SubjectView } from '@tomato/types';
import type { Metric, MetricEvaluation, MetricResult } from '../../generated/client';
import { type Ordering, sortItems } from '../../common/sort/sort';
import type { AnalysisContext } from '../analyses/analyses.types';
import { UpdateMetricDto } from './dto/update-metric.dto';
import { MetricHandlerFactory } from './handlers/metric-handler.factory';
import { filterBySubject, mergeMetricConfig, parseMetricConfig } from './metric-config';
import { MetricResultsRepository, type MetricResultSource } from './metric-results.repository';
import { DimensionsService, toDimensionValues } from '../dimensions/dimensions.service';
import type { DimensionCount } from '../dimensions/dimensions.types';
import { type SubjectSource, toSubjectView } from '../subjects/subject';
import { SubjectsService } from '../subjects/subjects.service';
import { MetricsRepository } from './metrics.repository';
import { summarizeMetrics } from './summarize-metrics';

const SORT_VALUE: Record<MetricSortField, (metric: MetricView) => string | number> = {
  type: ({ type }) => type,
  description: ({ description }) => description,
  unit: ({ unit }) => unit,
  status: ({ isActive }) => (isActive ? 0 : 1),
};

@Injectable()
export class MetricsService {
  constructor(
    private readonly metricsRepository: MetricsRepository,
    private readonly metricResultsRepository: MetricResultsRepository,
    private readonly subjectsService: SubjectsService,
    private readonly metricHandlerFactory: MetricHandlerFactory,
    private readonly dimensionsService: DimensionsService,
  ) {}

  async measure(analysisResultId: string, context: AnalysisContext): Promise<number> {
    const metrics = await this.metricsRepository.findAll({ isActive: true, schema: context.schema });
    const items: (Omit<MetricResultSource, 'dimensions'> & { dimensions?: DimensionCount[] })[] = [];
    const subjects: SubjectSource[] = [];
    for (const metric of metrics) {
      if (!this.metricHandlerFactory.supports(metric.type)) continue;
      const handled = await this.metricHandlerFactory.create(metric.type).handle(metric, context, analysisResultId);
      const measurements = filterBySubject(handled, parseMetricConfig(metric.config));
      for (const { value, subject, dimensions } of measurements) {
        if (subject) subjects.push(subject);
        items.push({ metricId: metric.id, subjectUuid: subject?.uuid ?? null, value, dimensions });
      }
    }
    await this.subjectsService.createMany(subjects);
    const links = await this.dimensionsService.link(items.map(({ dimensions }) => dimensions));
    return this.metricResultsRepository.createMany(
      analysisResultId,
      items.map((item, index) => ({ ...item, dimensions: links[index] })),
    );
  }

  async findAll(
    filter: { isActive?: boolean; schema?: AnalysisSchema } = {},
    ordering: Ordering<MetricSortField> = [],
  ): Promise<MetricView[]> {
    const metrics = await this.metricsRepository.findAll(filter);
    return sortItems(metrics.map((metric) => this.toView(metric)), SORT_VALUE, ordering);
  }

  async getById(id: string): Promise<MetricView> {
    const metric = await this.findOne(id);
    if (!metric) throw new NotFoundException({ code: ErrorCode.METRIC_NOT_FOUND });
    return metric;
  }

  async update(id: string, { description, isActive, isCard, isTrend, include, exclude }: UpdateMetricDto): Promise<MetricView> {
    const metric = await this.metricsRepository.findById(id);
    if (!metric) throw new NotFoundException({ code: ErrorCode.METRIC_NOT_FOUND });
    if ([description, isActive, isCard, isTrend, include, exclude].every((value) => value === undefined)) return this.toView(metric);
    if (isTrend && SUBJECT_METRIC_TYPES.includes(metric.type as MetricType))
      throw new BadRequestException({ code: ErrorCode.METRIC_TREND_UNSUPPORTED });

    const isConfigChanged = include !== undefined || exclude !== undefined;
    const config = isConfigChanged ? mergeMetricConfig(metric.config, { include, exclude }) : undefined;
    return this.toView(await this.metricsRepository.update(id, { description, isActive, isCard, isTrend, config }));
  }

  async findSubjects(metricId: string): Promise<SubjectView[]> {
    await this.getById(metricId);
    return this.subjectsService.findByMetric(metricId);
  }

  async findOne(id: string): Promise<MetricView | null> {
    const metric = await this.metricsRepository.findById(id);
    return metric ? this.toView(metric) : null;
  }

  findResults(analysisResultId: string): Promise<MetricResult[]> {
    return this.metricResultsRepository.findByAnalysisResult(analysisResultId);
  }

  findPassedHistory(
    filter: Parameters<MetricResultsRepository['findPassedHistory']>[0],
  ): ReturnType<MetricResultsRepository['findPassedHistory']> {
    return this.metricResultsRepository.findPassedHistory(filter);
  }

  async findResultPage(
    analysisResultId: string,
    filters: { metricType?: MetricType; subjectUuid?: string; dimensionIds?: string[] },
    limit: number,
    offset: number,
    ordering: Ordering<MetricResultSortField> = [],
  ): Promise<Paginated<MetricResultView>> {
    const { items, total } = await this.metricResultsRepository.findDetailedPage(analysisResultId, filters, limit, offset, ordering);
    return {
      total,
      items: items.map(({ id, value, subject, dimensions, metric, evaluations }) => ({
        id,
        value,
        subject: subject && toSubjectView(subject),
        dimensions: toDimensionValues(dimensions),
        metric: { id: metric.id, type: metric.type as MetricType, unit: metric.unit as MetricUnit, description: metric.description },
        evaluations: evaluations.map((evaluation) => this.toEvaluationView(evaluation)),
      })),
    };
  }

  async findResultFilterOptions(analysisResultId: string): Promise<MetricResultFilterOptions> {
    const [metricTypes, subjects, dimensions] = await Promise.all([
      this.metricsRepository.findTypesByAnalysisResult(analysisResultId),
      this.subjectsService.findByAnalysisResult(analysisResultId),
      this.metricResultsRepository.sumDimensions(analysisResultId).then((sums) => this.dimensionsService.toOptions(sums)),
    ]);
    return { metricTypes: metricTypes as MetricType[], subjects, dimensions };
  }

  async findSummaries(analysisResultId: string): Promise<MetricSummaryView[]> {
    return summarizeMetrics(await this.metricResultsRepository.findCardSources(analysisResultId));
  }

  async findHistory(
    metricId: string,
    limit: number,
    offset: number,
    ordering: Ordering<MetricHistorySortField> = [],
  ): Promise<Paginated<MetricHistoryItemView>> {
    await this.getById(metricId);
    const { items, total } = await this.metricResultsRepository.findHistoryByMetric(metricId, limit, offset, ordering);
    return {
      total,
      items: items.map(({ id, value, createdAt, subject, dimensions, evaluations, analysisResult: { analysis } }) => ({
        id,
        value,
        createdAt: createdAt.toISOString(),
        subject: subject && toSubjectView(subject),
        dimensions: toDimensionValues(dimensions),
        analysis: { id: analysis.id, title: analysis.title, repo: { id: analysis.repo.id, name: analysis.repo.name, slug: analysis.repo.slug } },
        evaluations: evaluations.map((evaluation) => this.toEvaluationView(evaluation)),
      })),
    };
  }

  private toEvaluationView({ status, aggregate, baseline, operator, threshold }: MetricEvaluation): MetricEvaluationView {
    return {
      status: status as MetricEvaluationStatus,
      aggregate: aggregate as MetricConditionAggregate,
      baseline,
      operator: operator as MetricConditionOperator,
      threshold,
    };
  }

  private toView({ id, schema, type, unit, description, isActive, isCard, isTrend, config }: Metric): MetricView {
    const { include, exclude } = parseMetricConfig(config);
    return {
      id,
      schema: schema as AnalysisSchema,
      type: type as MetricType,
      unit: unit as MetricUnit,
      description,
      isActive,
      isCard: isCard ?? false,
      isTrend: isTrend ?? false,
      include,
      exclude,
    };
  }
}
