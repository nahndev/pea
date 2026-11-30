import { AnalysisSchema, MetricType } from '@tomato/constants';
import type { Metric } from '../../../../generated/client';
import type { AnalysisContext } from '../../../analyses/analyses.types';
import { IssuesService } from '../../../issues/issues.service';
import { IssueCountHandler } from './issue-count.handler';

describe('IssueCountHandler', () => {
  const API_CONTEXT: AnalysisContext = { schema: AnalysisSchema.API, logPath: '/uploads/api_metric.log' };
  let issuesService: jest.Mocked<Pick<IssuesService, 'countBySeverity'>>;
  let issueCountHandler: IssueCountHandler;

  const metric = (type: string) => ({ id: 'm-1', type }) as Metric;

  beforeEach(() => {
    issuesService = { countBySeverity: jest.fn().mockResolvedValue(3) };
    issueCountHandler = new IssueCountHandler(issuesService as unknown as IssuesService);
  });

  it('counts the issues of the result with the severity of the metric', async () => {
    await expect(issueCountHandler.handle(metric(MetricType.BLOCKER_ISSUE_COUNT), API_CONTEXT, 'res-1')).resolves.toEqual([
      { value: 3 },
    ]);
    expect(issuesService.countBySeverity).toHaveBeenCalledWith('res-1', 'BLOCKER');
  });

  it('returns zero when no issue matches', async () => {
    issuesService.countBySeverity.mockResolvedValue(0);
    await expect(issueCountHandler.handle(metric(MetricType.LOW_ISSUE_COUNT), API_CONTEXT, 'res-1')).resolves.toEqual([
      { value: 0 },
    ]);
  });

  it('ignores metrics that are not issue counts', async () => {
    await expect(issueCountHandler.handle(metric(MetricType.P90), API_CONTEXT, 'res-1')).resolves.toEqual([]);
    expect(issuesService.countBySeverity).not.toHaveBeenCalled();
  });
});
