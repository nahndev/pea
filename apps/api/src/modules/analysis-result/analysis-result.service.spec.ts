import { Logger, NotFoundException } from '@nestjs/common';
import { AnalysisResultStatus, AnalysisSchema, ErrorCode, SortOrder } from '@tomato/constants';
import { AnalysesService } from '../analyses/analyses.service';
import { AnalysisContextFactory } from '../analyses/analysis-context.factory';
import { MetricConditionsService } from '../conditions/metric-conditions.service';
import { IssuesService } from '../issues/issues.service';
import { MetricsService } from '../metrics/metrics.service';
import { RuleHandlerFactory } from '../rules/handlers/rule-handler.factory';
import type { RuleHandler } from '../rules/handlers/rule-handler.types';
import { RulesService } from '../rules/rules.service';
import { AnalysisResultRepository } from './analysis-result.repository';
import { AnalysisResultService } from './analysis-result.service';

describe('AnalysisResultService', () => {
  let analysisResultRepository: jest.Mocked<Pick<AnalysisResultRepository, 'create' | 'finish' | 'deleteOlderThan'>>;
  let analysesService: jest.Mocked<Pick<AnalysesService, 'findOne'>>;
  let analysisContextFactory: jest.Mocked<Pick<AnalysisContextFactory, 'create'>>;
  let rulesService: jest.Mocked<Pick<RulesService, 'listBySchema'>>;
  let issuesService: jest.Mocked<Pick<IssuesService, 'createMany'>>;
  let ruleHandlerFactory: jest.Mocked<Pick<RuleHandlerFactory, 'supports' | 'create'>>;
  let metricsService: jest.Mocked<Pick<MetricsService, 'measure'>>;
  let metricConditionsService: jest.Mocked<Pick<MetricConditionsService, 'evaluate'>>;
  let handler: jest.Mocked<RuleHandler>;
  let analysisResultService: AnalysisResultService;

  const analysis = { id: 'an-1', schema: AnalysisSchema.API, apiData: { file: 'a.jsonl', path: 'p-1' } };
  const context = { schema: AnalysisSchema.API, logPath: '/uploads/p-1' };
  const ruleList = [
    { id: 'r-1', type: 'P90_FAILURE', severity: 'HIGH' },
    { id: 'r-2', type: 'P95_FAILURE', severity: 'LOW' },
  ];

  beforeEach(() => {
    analysisResultRepository = {
      create: jest.fn().mockResolvedValue({ id: 'res-1' }),
      finish: jest.fn().mockImplementation((id, data) => Promise.resolve({ id, ...data })),
      deleteOlderThan: jest.fn().mockResolvedValue(0),
    };
    analysesService = { findOne: jest.fn().mockResolvedValue(analysis) };
    analysisContextFactory = { create: jest.fn().mockReturnValue(context) };
    rulesService = { listBySchema: jest.fn().mockResolvedValue(ruleList) };
    issuesService = { createMany: jest.fn().mockImplementation((_, items: unknown[]) => items.length) };
    metricsService = { measure: jest.fn().mockResolvedValue(0) };
    metricConditionsService = { evaluate: jest.fn().mockResolvedValue(0) };
    handler = { handle: jest.fn().mockResolvedValue([]) };
    ruleHandlerFactory = {
      supports: jest.fn().mockImplementation((type: string) => type === 'P90_FAILURE'),
      create: jest.fn().mockReturnValue(handler),
    };
    analysisResultService = new AnalysisResultService(
      analysisResultRepository as unknown as AnalysisResultRepository,
      analysesService as unknown as AnalysesService,
      analysisContextFactory as unknown as AnalysisContextFactory,
      rulesService as unknown as RulesService,
      issuesService as unknown as IssuesService,
      ruleHandlerFactory as unknown as RuleHandlerFactory,
      metricsService as unknown as MetricsService,
      metricConditionsService as unknown as MetricConditionsService,
    );
  });

  it('runs every supported rule on the analysis and links issues to the result', async () => {
    handler.handle.mockImplementation((rule) => Promise.resolve([{ ruleId: rule.id, description: 'failed' }]));

    const result = await analysisResultService.run({ analysisId: 'an-1' });

    expect(handler.handle).toHaveBeenCalledTimes(1);
    expect(analysisContextFactory.create).toHaveBeenCalledWith(analysis);
    expect(handler.handle).toHaveBeenCalledWith(ruleList[0], context);
    expect(issuesService.createMany).toHaveBeenCalledWith('res-1', [
      { ruleId: 'r-1', description: 'failed', severity: 'HIGH' },
    ]);
    expect(result).toMatchObject({ status: AnalysisResultStatus.COMPLETED, issueCount: 1 });
  });

  it('measures metrics then evaluates conditions for the result', async () => {
    await analysisResultService.run({ analysisId: 'an-1' });

    expect(metricsService.measure).toHaveBeenCalledWith('res-1', context);
    expect(metricConditionsService.evaluate).toHaveBeenCalledWith('res-1', 'an-1', AnalysisSchema.API);
    expect(metricsService.measure.mock.invocationCallOrder[0]).toBeLessThan(
      metricConditionsService.evaluate.mock.invocationCallOrder[0],
    );
  });

  it('marks the result FAILED when measuring metrics throws', async () => {
    metricsService.measure.mockRejectedValue(new Error('duckdb'));

    await expect(analysisResultService.run({ analysisId: 'an-1' })).rejects.toThrow('duckdb');
    expect(metricConditionsService.evaluate).not.toHaveBeenCalled();
    expect(analysisResultRepository.finish).toHaveBeenCalledWith('res-1', {
      status: AnalysisResultStatus.FAILED,
      issueCount: 0,
    });
  });

  it('only loads the rules of the analysis schema', async () => {
    analysesService.findOne.mockResolvedValue({ ...analysis, schema: AnalysisSchema.QUERY } as never);

    await analysisResultService.run({ analysisId: 'an-1' });

    expect(rulesService.listBySchema).toHaveBeenCalledWith(AnalysisSchema.QUERY);
    expect(metricConditionsService.evaluate).toHaveBeenCalledWith('res-1', 'an-1', AnalysisSchema.QUERY);
  });

  it('completes with zero issues when nothing is found', async () => {
    await expect(analysisResultService.run({ analysisId: 'an-1' })).resolves.toMatchObject({
      status: AnalysisResultStatus.COMPLETED,
      issueCount: 0,
    });
  });

  it('skips rules whose type has no handler', async () => {
    await analysisResultService.run({ analysisId: 'an-1' });
    expect(ruleHandlerFactory.create).not.toHaveBeenCalledWith('P95_FAILURE');
  });

  it('marks the result FAILED with the issues so far and rethrows', async () => {
    ruleHandlerFactory.supports.mockReturnValue(true);
    handler.handle
      .mockResolvedValueOnce([{ ruleId: 'r-1', description: 'failed' }])
      .mockRejectedValueOnce(new Error('duckdb'));

    await expect(analysisResultService.run({ analysisId: 'an-1' })).rejects.toThrow('duckdb');
    expect(analysisResultRepository.finish).toHaveBeenCalledWith('res-1', {
      status: AnalysisResultStatus.FAILED,
      issueCount: 1,
    });
  });

  it('does not create a result when the analysis does not exist', async () => {
    analysesService.findOne.mockRejectedValue(
      new NotFoundException({ code: ErrorCode.ANALYSIS_NOT_FOUND }),
    );
    await expect(analysisResultService.run({ analysisId: 'missing' })).rejects.toBeInstanceOf(NotFoundException);
    expect(analysisResultRepository.create).not.toHaveBeenCalled();
  });

  it('rerun returns the new running result before the analysis finishes', async () => {
    let release: () => void = () => undefined;
    metricsService.measure.mockImplementation(() => new Promise((resolve) => (release = () => resolve(0))));

    await expect(analysisResultService.rerun('an-1')).resolves.toEqual({ id: 'res-1' });
    await new Promise(setImmediate);
    expect(analysisResultRepository.finish).not.toHaveBeenCalled();
    expect(analysisResultRepository.deleteOlderThan).not.toHaveBeenCalled();

    release();
    await new Promise(setImmediate);
    expect(analysisResultRepository.finish).toHaveBeenCalledWith('res-1', {
      status: AnalysisResultStatus.COMPLETED,
      issueCount: 0,
    });
    expect(analysisResultRepository.deleteOlderThan).toHaveBeenCalledWith({ id: 'res-1' });
  });

  it('rerun deletes older results only after evaluating conditions', async () => {
    await analysisResultService.rerun('an-1');
    await new Promise(setImmediate);

    expect(metricConditionsService.evaluate.mock.invocationCallOrder[0]).toBeLessThan(
      analysisResultRepository.deleteOlderThan.mock.invocationCallOrder[0],
    );
  });

  it('run does not delete older results', async () => {
    await analysisResultService.run({ analysisId: 'an-1' });
    expect(analysisResultRepository.deleteOlderThan).not.toHaveBeenCalled();
  });

  it('rerun marks the result FAILED without rejecting when the run throws', async () => {
    metricsService.measure.mockRejectedValue(new Error('duckdb'));
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    await expect(analysisResultService.rerun('an-1')).resolves.toEqual({ id: 'res-1' });
    await new Promise(setImmediate);

    expect(analysisResultRepository.finish).toHaveBeenCalledWith('res-1', {
      status: AnalysisResultStatus.FAILED,
      issueCount: 0,
    });
    expect(analysisResultRepository.deleteOlderThan).not.toHaveBeenCalled();
  });

  it('rerun does not create a result when the analysis does not exist', async () => {
    analysesService.findOne.mockRejectedValue(new NotFoundException({ code: ErrorCode.ANALYSIS_NOT_FOUND }));

    await expect(analysisResultService.rerun('missing')).rejects.toBeInstanceOf(NotFoundException);
    expect(analysisResultRepository.create).not.toHaveBeenCalled();
  });
});

describe('AnalysisResultService reads', () => {
  let analysisResultRepository: jest.Mocked<Pick<AnalysisResultRepository, 'findLatestByAnalysis'>>;
  let analysesService: jest.Mocked<Pick<AnalysesService, 'findOne'>>;
  let issuesService: jest.Mocked<Pick<IssuesService, 'findPage'>>;
  let metricsService: jest.Mocked<Pick<MetricsService, 'findResultPage' | 'findResultFilterOptions' | 'findSummaries'>>;
  let analysisResultService: AnalysisResultService;

  const query = { limit: 20, offset: 0 };

  beforeEach(() => {
    analysisResultRepository = { findLatestByAnalysis: jest.fn() };
    analysesService = { findOne: jest.fn().mockResolvedValue({ id: 'an-1' }) };
    issuesService = { findPage: jest.fn().mockResolvedValue({ items: [], total: 0 }) };
    metricsService = { findResultPage: jest.fn(), findResultFilterOptions: jest.fn(), findSummaries: jest.fn() };
    analysisResultService = new AnalysisResultService(
      analysisResultRepository as unknown as AnalysisResultRepository,
      analysesService as unknown as AnalysesService,
      {} as AnalysisContextFactory,
      {} as RulesService,
      issuesService as unknown as IssuesService,
      {} as RuleHandlerFactory,
      metricsService as unknown as MetricsService,
      {} as MetricConditionsService,
    );
  });

  it('lists the issues of the latest result with the filters', async () => {
    analysisResultRepository.findLatestByAnalysis.mockResolvedValue({ id: 'res-2' } as never);

    await analysisResultService.listIssues('an-1', { ...query, status: 'PLANNING' });

    expect(issuesService.findPage).toHaveBeenCalledWith('res-2', { ...query, status: 'PLANNING' });
  });

  it('returns empty pages while the analysis has no result yet', async () => {
    analysisResultRepository.findLatestByAnalysis.mockResolvedValue(null);

    await expect(analysisResultService.listIssues('an-1', query)).resolves.toEqual({ items: [], total: 0 });
    await expect(analysisResultService.listMetrics('an-1', query)).resolves.toEqual({ items: [], total: 0 });
    await expect(analysisResultService.listMetricSummaries('an-1')).resolves.toEqual([]);
    await expect(analysisResultService.listMetricFilterOptions('an-1')).resolves.toEqual({ metricTypes: [], subjects: [], dimensions: [] });
    await expect(analysisResultService.listIssueDimensions('an-1')).resolves.toEqual([]);
    expect(issuesService.findPage).not.toHaveBeenCalled();
    expect(metricsService.findResultPage).not.toHaveBeenCalled();
    expect(metricsService.findResultFilterOptions).not.toHaveBeenCalled();
    expect(metricsService.findSummaries).not.toHaveBeenCalled();
  });

  it('pages the metric results of the latest result', async () => {
    analysisResultRepository.findLatestByAnalysis.mockResolvedValue({ id: 'res-2' } as never);

    await analysisResultService.listMetrics('an-1', {
      limit: 20,
      offset: 40,
      metricType: 'ENDPOINT_P95',
      subjectUuid: 'su-1',
      ordering: [{ field: 'value', order: SortOrder.DESC }],
    });
    await analysisResultService.listMetricSummaries('an-1');
    await analysisResultService.listMetricFilterOptions('an-1');

    expect(metricsService.findResultPage).toHaveBeenCalledWith(
      'res-2',
      { metricType: 'ENDPOINT_P95', subjectUuid: 'su-1' },
      20,
      40,
      [{ field: 'value', order: SortOrder.DESC }],
    );
    expect(metricsService.findSummaries).toHaveBeenCalledWith('res-2');
    expect(metricsService.findResultFilterOptions).toHaveBeenCalledWith('res-2');
  });

  it('propagates ANALYSIS_NOT_FOUND from the analysis lookup', async () => {
    analysesService.findOne.mockRejectedValue(new NotFoundException({ code: ErrorCode.ANALYSIS_NOT_FOUND }));

    await expect(analysisResultService.listMetrics('missing', query)).rejects.toBeInstanceOf(NotFoundException);
    expect(analysisResultRepository.findLatestByAnalysis).not.toHaveBeenCalled();
  });
});
