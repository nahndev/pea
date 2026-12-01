import { Injectable, Logger } from '@nestjs/common';
import { type AnalysisSchema, AnalysisResultStatus } from '@tomato/constants';
import type { DimensionValue, IssueView, MetricResultFilterOptions, MetricResultView, MetricSummaryView, Paginated } from '@tomato/types';
import type { AnalysisResult } from '../../generated/client';
import type { AnalysisWithData } from '../analyses/analyses.types';
import { AnalysesService } from '../analyses/analyses.service';
import { AnalysisContextFactory } from '../analyses/analysis-context.factory';
import { MetricConditionsService } from '../conditions/metric-conditions.service';
import { ListIssuesQueryDto } from '../issues/dto/list-issues-query.dto';
import { IssuesService } from '../issues/issues.service';
import { ListMetricResultsQueryDto } from '../metrics/dto/list-metric-results-query.dto';
import { MetricsService } from '../metrics/metrics.service';
import { RuleHandlerFactory } from '../rules/handlers/rule-handler.factory';
import { RulesService } from '../rules/rules.service';
import { AnalysisResultRepository } from './analysis-result.repository';
import { RunAnalysisDto } from './dto/run-analysis.dto';

@Injectable()
export class AnalysisResultService {
  private readonly logger = new Logger(AnalysisResultService.name);

  constructor(
    private readonly analysisResultRepository: AnalysisResultRepository,
    private readonly analysesService: AnalysesService,
    private readonly analysisContextFactory: AnalysisContextFactory,
    private readonly rulesService: RulesService,
    private readonly issuesService: IssuesService,
    private readonly ruleHandlerFactory: RuleHandlerFactory,
    private readonly metricsService: MetricsService,
    private readonly metricConditionsService: MetricConditionsService,
  ) {}

  async run({ analysisId }: RunAnalysisDto): Promise<AnalysisResult> {
    const analysis = await this.analysesService.findOne(analysisId);
    const result = await this.analysisResultRepository.create(analysis.id);
    return this.execute(analysis, result);
  }

  async rerun(analysisId: string): Promise<AnalysisResult> {
    const analysis = await this.analysesService.findOne(analysisId);
    const result = await this.analysisResultRepository.create(analysis.id);
    this.execute(analysis, result)
      .then(() => this.analysisResultRepository.deleteOlderThan(result))
      .catch((error: unknown) =>
        this.logger.error(`Re-analysis ${result.id} failed`, error instanceof Error ? error.stack : String(error)),
      );
    return result;
  }

  async listIssues(analysisId: string, query: ListIssuesQueryDto): Promise<Paginated<IssueView>> {
    const result = await this.findLatest(analysisId);
    if (!result) return { items: [], total: 0 };
    return this.issuesService.findPage(result.id, query);
  }

  async listIssueDimensions(analysisId: string): Promise<DimensionValue[]> {
    const result = await this.findLatest(analysisId);
    return result ? this.issuesService.findDimensionOptions(result.id) : [];
  }

  async listMetrics(
    analysisId: string,
    { metricType, subjectUuid, dimension, limit, offset, ordering }: ListMetricResultsQueryDto,
  ): Promise<Paginated<MetricResultView>> {
    const result = await this.findLatest(analysisId);
    if (!result) return { items: [], total: 0 };
    return this.metricsService.findResultPage(result.id, { metricType, subjectUuid, dimensionIds: dimension }, limit, offset, ordering);
  }

  async listMetricFilterOptions(analysisId: string): Promise<MetricResultFilterOptions> {
    const result = await this.findLatest(analysisId);
    if (!result) return { metricTypes: [], subjects: [], dimensions: [] };
    return this.metricsService.findResultFilterOptions(result.id);
  }

  async listMetricSummaries(analysisId: string): Promise<MetricSummaryView[]> {
    const result = await this.findLatest(analysisId);
    if (!result) return [];
    return this.metricsService.findSummaries(result.id);
  }

  private async findLatest(analysisId: string): Promise<AnalysisResult | null> {
    await this.analysesService.findOne(analysisId);
    return this.analysisResultRepository.findLatestByAnalysis(analysisId);
  }

  private async execute(analysis: AnalysisWithData, result: AnalysisResult): Promise<AnalysisResult> {
    const schema = analysis.schema as AnalysisSchema;
    let issueCount = 0;
    try {
      const context = this.analysisContextFactory.create(analysis);
      const rules = await this.rulesService.listBySchema(schema);
      for (const rule of rules) {
        if (!this.ruleHandlerFactory.supports(rule.type)) continue;
        const issues = await this.ruleHandlerFactory.create(rule.type).handle(rule, context);
        issueCount += await this.issuesService.createMany(
          result.id,
          issues.map((issue) => ({ ...issue, severity: rule.severity })),
        );
      }
      await this.metricsService.measure(result.id, context);
      await this.metricConditionsService.evaluate(result.id, analysis.id, schema);
    } catch (error) {
      await this.analysisResultRepository.finish(result.id, { status: AnalysisResultStatus.FAILED, issueCount });
      throw error;
    }
    return this.analysisResultRepository.finish(result.id, { status: AnalysisResultStatus.COMPLETED, issueCount });
  }
}
