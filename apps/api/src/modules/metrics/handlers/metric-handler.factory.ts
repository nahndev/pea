import { Injectable, UnprocessableEntityException } from '@nestjs/common';
import { ErrorCode, MetricType } from '@tomato/constants';
import { EndpointPercentileHandler } from './api/endpoint-percentile.handler';
import { IssueCountHandler } from './common/issue-count.handler';
import type { MetricHandler } from './metric-handler.types';
import { PercentileHandler } from './api/percentile.handler';
import { ErrorCountHandler } from './bug/error-count.handler';
import { ErrorOccurrencesHandler } from './bug/error-occurrences.handler';
import { PageLoadStatHandler } from './frontend/page-load-stat.handler';
import { PagePercentileHandler } from './frontend/page-percentile.handler';
import { TenantPagePercentileHandler } from './frontend/tenant-page-percentile.handler';
import { TenantPercentileHandler } from './frontend/tenant-percentile.handler';
import { NPlusOneOccurrencesHandler } from './n-plus-one/n-plus-one-occurrences.handler';
import { NPlusOneStatHandler } from './n-plus-one/n-plus-one-stat.handler';

@Injectable()
export class MetricHandlerFactory {
  private readonly handlers: ReadonlyMap<string, MetricHandler>;

  constructor(
    percentileHandler: PercentileHandler,
    issueCountHandler: IssueCountHandler,
    endpointPercentileHandler: EndpointPercentileHandler,
    errorCountHandler: ErrorCountHandler,
    errorOccurrencesHandler: ErrorOccurrencesHandler,
    pageLoadStatHandler: PageLoadStatHandler,
    pagePercentileHandler: PagePercentileHandler,
    nPlusOneStatHandler: NPlusOneStatHandler,
    nPlusOneOccurrencesHandler: NPlusOneOccurrencesHandler,
    tenantPercentileHandler: TenantPercentileHandler,
    tenantPagePercentileHandler: TenantPagePercentileHandler,
  ) {
    this.handlers = new Map<string, MetricHandler>([
      [MetricType.P50, percentileHandler],
      [MetricType.P90, percentileHandler],
      [MetricType.P95, percentileHandler],
      [MetricType.ENDPOINT_P95, endpointPercentileHandler],
      [MetricType.BLOCKER_ISSUE_COUNT, issueCountHandler],
      [MetricType.HIGH_ISSUE_COUNT, issueCountHandler],
      [MetricType.MEDIUM_ISSUE_COUNT, issueCountHandler],
      [MetricType.LOW_ISSUE_COUNT, issueCountHandler],
      [MetricType.INFO_ISSUE_COUNT, issueCountHandler],
      [MetricType.ERROR_COUNT, errorCountHandler],
      [MetricType.CRITICAL_ERROR_COUNT, errorCountHandler],
      [MetricType.ERROR_GROUP_COUNT, errorCountHandler],
      [MetricType.ERROR_OCCURRENCES, errorOccurrencesHandler],
      [MetricType.PAGE_FROM_ROUTE_P95, pagePercentileHandler],
      [MetricType.PAGE_RELOAD_P95, pagePercentileHandler],
      [MetricType.VISIBLE_P95, pageLoadStatHandler],
      [MetricType.LONG_FRAME_P95, pageLoadStatHandler],
      [MetricType.REQUEST_COUNT_P95, pageLoadStatHandler],
      [MetricType.PAGE_LOAD_COUNT, pageLoadStatHandler],
      [MetricType.ABORTED_PAGE_LOAD_RATE, pageLoadStatHandler],
      [MetricType.FROM_ROUTE_P50, pageLoadStatHandler],
      [MetricType.FROM_ROUTE_P90, pageLoadStatHandler],
      [MetricType.FROM_ROUTE_P95, pageLoadStatHandler],
      [MetricType.N_PLUS_ONE_COUNT, nPlusOneStatHandler],
      [MetricType.N_PLUS_ONE_QUERY_COUNT, nPlusOneStatHandler],
      [MetricType.N_PLUS_ONE_ENDPOINT_COUNT, nPlusOneStatHandler],
      [MetricType.REPEATED_QUERY_COUNT, nPlusOneStatHandler],
      [MetricType.QUERY_REPEATS_P95, nPlusOneStatHandler],
      [MetricType.MAX_QUERY_REPEATS, nPlusOneStatHandler],
      [MetricType.QUERY_N_PLUS_ONE_COUNT, nPlusOneOccurrencesHandler],
      [MetricType.ENDPOINT_N_PLUS_ONE_COUNT, nPlusOneOccurrencesHandler],
      [MetricType.TENANT_P50, tenantPercentileHandler],
      [MetricType.TENANT_P90, tenantPercentileHandler],
      [MetricType.TENANT_P95, tenantPercentileHandler],
      [MetricType.TENANT_PAGE_FROM_ROUTE_P95, tenantPagePercentileHandler],
      [MetricType.TENANT_PAGE_RELOAD_P95, tenantPagePercentileHandler],
    ]);
  }

  supports(type: string): boolean {
    return this.handlers.has(type);
  }

  create(type: string): MetricHandler {
    const handler = this.handlers.get(type);
    if (!handler) throw new UnprocessableEntityException({ code: ErrorCode.METRIC_TYPE_UNSUPPORTED });
    return handler;
  }
}
