import { MetricType, Severity, SubjectType } from '@tomato/constants';
import { BUG_LOG_GROUP_COLUMN, BUG_LOG_IS_CRITICAL_COLUMN } from '../files/bug-log-events';
import {
  FRONTEND_DURATION_COLUMN,
  FRONTEND_IS_ABORTED_COLUMN,
  FRONTEND_IS_FROM_ROUTE_COLUMN,
  FRONTEND_LONG_FRAME_COLUMN,
  FRONTEND_REQUEST_COUNT_COLUMN,
  FRONTEND_VISIBLE_COLUMN,
} from '../files/frontend-page-loads';
import { N_PLUS_ONE_ENDPOINT_COLUMN, N_PLUS_ONE_REPEATS_COLUMN, N_PLUS_ONE_STATEMENT_COLUMN } from '../files/n-plus-one-queries';

export const MAX_METRIC_SUBJECT_FILTERS = 200;
/** Error groups measured per analysis, most frequent first */
export const MAX_ERROR_SUBJECTS = 50;
/** Statements or endpoints measured per N+1 analysis, most detected first */
export const MAX_N_PLUS_ONE_SUBJECTS = 50;
/** Pages × tenants measured per frontend analysis, slowest first */
export const MAX_TENANT_PAGE_SUBJECTS = 50;
/** Settled loads a page × tenant needs to be measured: a percentile of a few loads is noise */
export const MIN_TENANT_PAGE_LOADS = 20;

export const PERCENTILE_BY_METRIC_TYPE: ReadonlyMap<string, number> = new Map([
  [MetricType.P50, 0.5],
  [MetricType.P90, 0.9],
  [MetricType.P95, 0.95],
  [MetricType.ENDPOINT_P95, 0.95],
  [MetricType.PAGE_FROM_ROUTE_P95, 0.95],
  [MetricType.PAGE_RELOAD_P95, 0.95],
  [MetricType.TENANT_P50, 0.5],
  [MetricType.TENANT_P90, 0.9],
  [MetricType.TENANT_P95, 0.95],
  [MetricType.TENANT_PAGE_FROM_ROUTE_P95, 0.95],
  [MetricType.TENANT_PAGE_RELOAD_P95, 0.95],
]);

/** Page loads measured by the per-page percentiles: from another route, or reloads and first loads */
export const PAGE_LOAD_FILTER_BY_METRIC_TYPE: ReadonlyMap<string, string> = new Map([
  [MetricType.PAGE_FROM_ROUTE_P95, FRONTEND_IS_FROM_ROUTE_COLUMN],
  [MetricType.PAGE_RELOAD_P95, `NOT ${FRONTEND_IS_FROM_ROUTE_COLUMN}`],
  [MetricType.TENANT_PAGE_FROM_ROUTE_P95, FRONTEND_IS_FROM_ROUTE_COLUMN],
  [MetricType.TENANT_PAGE_RELOAD_P95, `NOT ${FRONTEND_IS_FROM_ROUTE_COLUMN}`],
]);

export const SEVERITY_BY_METRIC_TYPE: ReadonlyMap<string, Severity> = new Map([
  [MetricType.BLOCKER_ISSUE_COUNT, Severity.BLOCKER],
  [MetricType.HIGH_ISSUE_COUNT, Severity.HIGH],
  [MetricType.MEDIUM_ISSUE_COUNT, Severity.MEDIUM],
  [MetricType.LOW_ISSUE_COUNT, Severity.LOW],
  [MetricType.INFO_ISSUE_COUNT, Severity.INFO],
]);

/** Aggregate over the bug_log events of an analysis */
export const BUG_LOG_AGGREGATE_BY_METRIC_TYPE: ReadonlyMap<string, string> = new Map([
  [MetricType.ERROR_COUNT, 'count(*)'],
  [MetricType.CRITICAL_ERROR_COUNT, `count(*) FILTER (WHERE ${BUG_LOG_IS_CRITICAL_COLUMN})`],
  [MetricType.ERROR_GROUP_COUNT, `count(DISTINCT ${BUG_LOG_GROUP_COLUMN})`],
]);

/** Aggregate over the frontend_metric page loads of an analysis; a null value is not measured */
/** Load duration percentile of navigations from another route */
const fromRoutePercentile = (percentile: number) =>
  `quantile_cont(${FRONTEND_DURATION_COLUMN}, ${percentile}) FILTER (WHERE ${FRONTEND_IS_FROM_ROUTE_COLUMN})`;

export const FRONTEND_AGGREGATE_BY_METRIC_TYPE: ReadonlyMap<string, string> = new Map([
  [MetricType.VISIBLE_P95, `quantile_cont(${FRONTEND_VISIBLE_COLUMN}, 0.95)`],
  [MetricType.LONG_FRAME_P95, `quantile_cont(${FRONTEND_LONG_FRAME_COLUMN}, 0.95)`],
  [MetricType.REQUEST_COUNT_P95, `quantile_cont(${FRONTEND_REQUEST_COUNT_COLUMN}, 0.95)`],
  [MetricType.PAGE_LOAD_COUNT, 'count(*)'],
  [MetricType.ABORTED_PAGE_LOAD_RATE, `100 * avg(${FRONTEND_IS_ABORTED_COLUMN}::int)`],
  [MetricType.FROM_ROUTE_P50, fromRoutePercentile(0.5)],
  [MetricType.FROM_ROUTE_P90, fromRoutePercentile(0.9)],
  [MetricType.FROM_ROUTE_P95, fromRoutePercentile(0.95)],
]);

/** Aggregate over the n_plus_one_log rows of an analysis; a null value is not measured */
export const N_PLUS_ONE_AGGREGATE_BY_METRIC_TYPE: ReadonlyMap<string, string> = new Map([
  [MetricType.N_PLUS_ONE_COUNT, 'count(*)'],
  [MetricType.N_PLUS_ONE_QUERY_COUNT, `count(DISTINCT ${N_PLUS_ONE_STATEMENT_COLUMN})`],
  [MetricType.N_PLUS_ONE_ENDPOINT_COUNT, `count(DISTINCT ${N_PLUS_ONE_ENDPOINT_COLUMN})`],
  [MetricType.REPEATED_QUERY_COUNT, `coalesce(sum(${N_PLUS_ONE_REPEATS_COLUMN}), 0)`],
  [MetricType.QUERY_REPEATS_P95, `quantile_cont(${N_PLUS_ONE_REPEATS_COLUMN}, 0.95)`],
  [MetricType.MAX_QUERY_REPEATS, `max(${N_PLUS_ONE_REPEATS_COLUMN})`],
]);

/** Column and subject type of the N+1 detections counted per subject */
export const N_PLUS_ONE_SUBJECT_BY_METRIC_TYPE: ReadonlyMap<string, { column: string; type: SubjectType }> = new Map([
  [MetricType.QUERY_N_PLUS_ONE_COUNT, { column: N_PLUS_ONE_STATEMENT_COLUMN, type: SubjectType.QUERY }],
  [MetricType.ENDPOINT_N_PLUS_ONE_COUNT, { column: N_PLUS_ONE_ENDPOINT_COLUMN, type: SubjectType.API }],
]);
