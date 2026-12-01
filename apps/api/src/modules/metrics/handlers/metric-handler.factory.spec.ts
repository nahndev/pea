import { UnprocessableEntityException } from '@nestjs/common';
import { ErrorCode, MetricType } from '@tomato/constants';
import { EndpointPercentileHandler } from './api/endpoint-percentile.handler';
import { IssueCountHandler } from './common/issue-count.handler';
import { MetricHandlerFactory } from './metric-handler.factory';
import { PercentileHandler } from './api/percentile.handler';
import { ErrorCountHandler } from './bug/error-count.handler';
import { ErrorOccurrencesHandler } from './bug/error-occurrences.handler';
import { PageLoadStatHandler } from './frontend/page-load-stat.handler';
import { PagePercentileHandler } from './frontend/page-percentile.handler';
import { TenantPagePercentileHandler } from './frontend/tenant-page-percentile.handler';
import { TenantPercentileHandler } from './frontend/tenant-percentile.handler';
import { NPlusOneOccurrencesHandler } from './n-plus-one/n-plus-one-occurrences.handler';
import { NPlusOneStatHandler } from './n-plus-one/n-plus-one-stat.handler';

describe('MetricHandlerFactory', () => {
  const percentileHandler = {} as PercentileHandler;
  const issueCountHandler = {} as IssueCountHandler;
  const endpointPercentileHandler = {} as EndpointPercentileHandler;
  const errorCountHandler = {} as ErrorCountHandler;
  const errorOccurrencesHandler = {} as ErrorOccurrencesHandler;
  const pageLoadStatHandler = {} as PageLoadStatHandler;
  const pagePercentileHandler = {} as PagePercentileHandler;
  const nPlusOneStatHandler = {} as NPlusOneStatHandler;
  const nPlusOneOccurrencesHandler = {} as NPlusOneOccurrencesHandler;
  const tenantPercentileHandler = {} as TenantPercentileHandler;
  const tenantPagePercentileHandler = {} as TenantPagePercentileHandler;
  const metricHandlerFactory = new MetricHandlerFactory(
    percentileHandler,
    issueCountHandler,
    endpointPercentileHandler,
    errorCountHandler,
    errorOccurrencesHandler,
    pageLoadStatHandler,
    pagePercentileHandler,
    nPlusOneStatHandler,
    nPlusOneOccurrencesHandler,
    tenantPercentileHandler,
    tenantPagePercentileHandler,
  );

  it.each([MetricType.P50, MetricType.P90, MetricType.P95])('returns the percentile handler for %s', (type) => {
    expect(metricHandlerFactory.create(type)).toBe(percentileHandler);
  });

  it('returns the endpoint percentile handler for ENDPOINT_P95', () => {
    expect(metricHandlerFactory.create(MetricType.ENDPOINT_P95)).toBe(endpointPercentileHandler);
  });

  it.each([
    [MetricType.ERROR_COUNT, errorCountHandler],
    [MetricType.CRITICAL_ERROR_COUNT, errorCountHandler],
    [MetricType.ERROR_GROUP_COUNT, errorCountHandler],
    [MetricType.ERROR_OCCURRENCES, errorOccurrencesHandler],
  ])('returns the bug handler of %s', (type, handler) => {
    expect(metricHandlerFactory.create(type)).toBe(handler);
  });

  it.each([
    [MetricType.PAGE_FROM_ROUTE_P95, pagePercentileHandler],
    [MetricType.PAGE_RELOAD_P95, pagePercentileHandler],
    [MetricType.TENANT_P50, tenantPercentileHandler],
    [MetricType.TENANT_P95, tenantPercentileHandler],
    [MetricType.TENANT_PAGE_RELOAD_P95, tenantPagePercentileHandler],
    [MetricType.VISIBLE_P95, pageLoadStatHandler],
    [MetricType.LONG_FRAME_P95, pageLoadStatHandler],
    [MetricType.REQUEST_COUNT_P95, pageLoadStatHandler],
    [MetricType.PAGE_LOAD_COUNT, pageLoadStatHandler],
    [MetricType.ABORTED_PAGE_LOAD_RATE, pageLoadStatHandler],
    [MetricType.FROM_ROUTE_P50, pageLoadStatHandler],
    [MetricType.FROM_ROUTE_P90, pageLoadStatHandler],
    [MetricType.FROM_ROUTE_P95, pageLoadStatHandler],
  ])('returns the frontend handler of %s', (type, handler) => {
    expect(metricHandlerFactory.create(type)).toBe(handler);
  });

  it.each([
    [MetricType.N_PLUS_ONE_COUNT, nPlusOneStatHandler],
    [MetricType.N_PLUS_ONE_QUERY_COUNT, nPlusOneStatHandler],
    [MetricType.N_PLUS_ONE_ENDPOINT_COUNT, nPlusOneStatHandler],
    [MetricType.REPEATED_QUERY_COUNT, nPlusOneStatHandler],
    [MetricType.QUERY_REPEATS_P95, nPlusOneStatHandler],
    [MetricType.MAX_QUERY_REPEATS, nPlusOneStatHandler],
    [MetricType.QUERY_N_PLUS_ONE_COUNT, nPlusOneOccurrencesHandler],
    [MetricType.ENDPOINT_N_PLUS_ONE_COUNT, nPlusOneOccurrencesHandler],
  ])('returns the N+1 handler of %s', (type, handler) => {
    expect(metricHandlerFactory.create(type)).toBe(handler);
  });

  it.each([
    MetricType.BLOCKER_ISSUE_COUNT,
    MetricType.HIGH_ISSUE_COUNT,
    MetricType.MEDIUM_ISSUE_COUNT,
    MetricType.LOW_ISSUE_COUNT,
    MetricType.INFO_ISSUE_COUNT,
  ])('returns the issue count handler for %s', (type) => {
    expect(metricHandlerFactory.create(type)).toBe(issueCountHandler);
  });

  it('supports every metric type', () => {
    for (const type of Object.values(MetricType)) expect(metricHandlerFactory.supports(type)).toBe(true);
  });

  it('throws METRIC_TYPE_UNSUPPORTED when no handler exists', () => {
    expect.assertions(2);
    expect(metricHandlerFactory.supports('UNKNOWN')).toBe(false);
    try {
      metricHandlerFactory.create('UNKNOWN');
    } catch (error) {
      expect((error as UnprocessableEntityException).getResponse()).toEqual({
        code: ErrorCode.METRIC_TYPE_UNSUPPORTED,
      });
    }
  });
});
