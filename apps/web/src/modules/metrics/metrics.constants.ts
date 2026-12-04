import { MetricConditionAggregate, MetricConditionOperator, MetricResultSortField, MetricType, MetricUnit } from '@tomato/constants';

export const METRIC_TYPES = [MetricType.P50, MetricType.P90, MetricType.P95] as const;

export const METRIC_LABEL: Record<MetricType, string> = {
  [MetricType.P50]: 'P50 duration',
  [MetricType.P90]: 'P90 duration',
  [MetricType.P95]: 'P95 duration',
  [MetricType.FROM_ROUTE_P50]: 'P50 duration from another route',
  [MetricType.FROM_ROUTE_P90]: 'P90 duration from another route',
  [MetricType.FROM_ROUTE_P95]: 'P95 duration from another route',
  [MetricType.ENDPOINT_P95]: 'P95 duration per endpoint',
  [MetricType.BLOCKER_ISSUE_COUNT]: 'Blocker issues',
  [MetricType.HIGH_ISSUE_COUNT]: 'High issues',
  [MetricType.MEDIUM_ISSUE_COUNT]: 'Medium issues',
  [MetricType.LOW_ISSUE_COUNT]: 'Low issues',
  [MetricType.INFO_ISSUE_COUNT]: 'Info issues',
  [MetricType.ERROR_COUNT]: 'Errors',
  [MetricType.CRITICAL_ERROR_COUNT]: 'Critical errors',
  [MetricType.ERROR_GROUP_COUNT]: 'Distinct errors',
  [MetricType.ERROR_OCCURRENCES]: 'Occurrences per error',
  [MetricType.PAGE_FROM_ROUTE_P95]: 'P95 load duration per page from another route',
  [MetricType.PAGE_RELOAD_P95]: 'P95 load duration per page on reload',
  [MetricType.VISIBLE_P95]: 'P95 time to visible',
  [MetricType.LONG_FRAME_P95]: 'P95 long frame time',
  [MetricType.REQUEST_COUNT_P95]: 'P95 requests per page load',
  [MetricType.PAGE_LOAD_COUNT]: 'Page loads',
  [MetricType.ABORTED_PAGE_LOAD_RATE]: 'Aborted page loads',
  [MetricType.N_PLUS_ONE_COUNT]: 'N+1 queries detected',
  [MetricType.N_PLUS_ONE_QUERY_COUNT]: 'Distinct N+1 statements',
  [MetricType.N_PLUS_ONE_ENDPOINT_COUNT]: 'Endpoints with N+1 queries',
  [MetricType.REPEATED_QUERY_COUNT]: 'Repeated query runs',
  [MetricType.QUERY_REPEATS_P95]: 'P95 runs per N+1 query',
  [MetricType.MAX_QUERY_REPEATS]: 'Max runs of a statement in one request',
  [MetricType.QUERY_N_PLUS_ONE_COUNT]: 'N+1 detections per statement',
  [MetricType.ENDPOINT_N_PLUS_ONE_COUNT]: 'N+1 detections per endpoint',
  [MetricType.TENANT_PAGE_FROM_ROUTE_P95]: 'P95 load duration per page and tenant from another route',
  [MetricType.TENANT_PAGE_RELOAD_P95]: 'P95 load duration per page and tenant on reload',
  [MetricType.TENANT_PAGE_VISIBLE_P95]: 'P95 time to visible per page and tenant',
  [MetricType.TENANT_PAGE_LONG_FRAME_P95]: 'P95 long frame time per page and tenant',
  [MetricType.TENANT_PAGE_REQUEST_COUNT_P95]: 'P95 requests per load per page and tenant',
  [MetricType.TENANT_PAGE_LOAD_COUNT]: 'Page loads per page and tenant',
  [MetricType.TENANT_PAGE_ABORTED_RATE]: 'Aborted page loads per page and tenant',
  [MetricType.TENANT_PAGE_P50]: 'P50 load duration per page and tenant',
  [MetricType.TENANT_PAGE_P90]: 'P90 load duration per page and tenant',
  [MetricType.TENANT_PAGE_P95]: 'P95 load duration per page and tenant',
  [MetricType.TENANT_PAGE_P95_RATIO]: 'P95 load duration per page and tenant against all tenants',
  [MetricType.TENANT_PAGE_SLOW_RATE]: 'Loads over 5 s per page and tenant',
  [MetricType.TENANT_PAGE_ACCOUNT_COUNT]: 'Accounts per page and tenant',
};

export const METRIC_UNIT_LABEL: Record<MetricUnit, string> = {
  [MetricUnit.MILLISECOND]: 'ms',
  [MetricUnit.COUNT]: 'count',
  [MetricUnit.PERCENT]: '%',
};

export const VIOLATION_PHRASE: Record<MetricConditionOperator, string> = {
  [MetricConditionOperator.GT]: 'above',
  [MetricConditionOperator.GTE]: 'at or above',
  [MetricConditionOperator.LT]: 'below',
  [MetricConditionOperator.LTE]: 'at or below',
};

export const AGGREGATE_LABEL: Record<MetricConditionAggregate, string> = {
  [MetricConditionAggregate.NONE]: 'Each result',
  [MetricConditionAggregate.MIN]: 'Min',
  [MetricConditionAggregate.MAX]: 'Max',
  [MetricConditionAggregate.AVERAGE]: 'Average',
  [MetricConditionAggregate.MEDIAN]: 'Median',
};

export const TREND_LIMIT = 20;

export const METRIC_RESULTS_ANCHOR = 'metric-results-heading';

export const SERIES_SEPARATOR = ',';

export const SERIES_LIMIT_SEPARATOR = '~';

export const METRIC_RESULT_SORT_FIELD_LABEL: Record<MetricResultSortField, string> = {
  [MetricResultSortField.METRIC]: 'Metric',
  [MetricResultSortField.SUBJECT]: 'Subject',
  [MetricResultSortField.VALUE]: 'Value',
  [MetricResultSortField.UNIT]: 'Unit',
};
