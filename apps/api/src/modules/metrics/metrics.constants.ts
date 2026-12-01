import { IDENTITY_VALUE_PATTERN, IdentityType, MetricType, Severity, SubjectType } from '@tomato/constants';
import { BUG_LOG_GROUP_COLUMN, BUG_LOG_IS_CRITICAL_COLUMN } from '../files/bug-log-events';
import {
  FRONTEND_DURATION_COLUMN,
  FRONTEND_IS_ABORTED_COLUMN,
  FRONTEND_IS_FROM_ROUTE_COLUMN,
  FRONTEND_LONG_FRAME_COLUMN,
  FRONTEND_REQUEST_COUNT_COLUMN,
  FRONTEND_VISIBLE_COLUMN,
} from '../files/frontend-page-loads';
import { IDENTITIES_COLUMN } from '../files/log-identities';
import { N_PLUS_ONE_ENDPOINT_COLUMN, N_PLUS_ONE_REPEATS_COLUMN, N_PLUS_ONE_STATEMENT_COLUMN } from '../files/n-plus-one-queries';

export const MAX_METRIC_SUBJECT_FILTERS = 200;
/** Error groups measured per analysis, most frequent first */
export const MAX_ERROR_SUBJECTS = 50;
/** Statements or endpoints measured per N+1 analysis, most detected first */
export const MAX_N_PLUS_ONE_SUBJECTS = 50;
/** Pages × tenants measured per frontend metric, highest value first */
export const MAX_TENANT_PAGE_SUBJECTS = 50;

export const PERCENTILE_BY_METRIC_TYPE: ReadonlyMap<string, number> = new Map([
  [MetricType.P50, 0.5],
  [MetricType.P90, 0.9],
  [MetricType.P95, 0.95],
  [MetricType.ENDPOINT_P95, 0.95],
  [MetricType.PAGE_FROM_ROUTE_P95, 0.95],
  [MetricType.PAGE_RELOAD_P95, 0.95],
]);

/** Page loads measured by the per-page percentiles: from another route, or reloads and first loads */
export const PAGE_LOAD_FILTER_BY_METRIC_TYPE: ReadonlyMap<string, string> = new Map([
  [MetricType.PAGE_FROM_ROUTE_P95, FRONTEND_IS_FROM_ROUTE_COLUMN],
  [MetricType.PAGE_RELOAD_P95, `NOT ${FRONTEND_IS_FROM_ROUTE_COLUMN}`],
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

/** Loads a page × tenant needs for a percentile or a rate: a few loads are noise */
export const MIN_TENANT_PAGE_LOADS = 20;

/** Loads slower than this are slow, as for the `SLOW_PAGE` rule default */
export const SLOW_LOAD_MS = 5000;

/** Aggregate of a page on a tenant, the loads it reads, and the loads a page × tenant needs to be measured */
export interface TenantPageMetric {
  aggregate: string;
  where?: string;
  minLoads: number;
  /** Aggregate of the page over every tenant, read by `aggregate` as `page_value` */
  pageAggregate?: string;
}

const durationP95 = `quantile_cont(${FRONTEND_DURATION_COLUMN}, 0.95)`;

/** Valid ids of an identity type in a load */
const identityIds = (type: IdentityType) => {
  const id = `json_extract_string(${IDENTITIES_COLUMN}, '$.${type}')`;
  return `CASE WHEN regexp_full_match(${id}, '${IDENTITY_VALUE_PATTERN.source}', 'i') THEN ${id} END`;
};

const tenantPageP95 = (column: string, where?: string): TenantPageMetric => ({ aggregate: `quantile_cont(${column}, 0.95)`, where, minLoads: MIN_TENANT_PAGE_LOADS });

export const TENANT_PAGE_METRIC_BY_TYPE: ReadonlyMap<string, TenantPageMetric> = new Map([
  [MetricType.TENANT_PAGE_FROM_ROUTE_P95, tenantPageP95(FRONTEND_DURATION_COLUMN, FRONTEND_IS_FROM_ROUTE_COLUMN)],
  [MetricType.TENANT_PAGE_RELOAD_P95, tenantPageP95(FRONTEND_DURATION_COLUMN, `NOT ${FRONTEND_IS_FROM_ROUTE_COLUMN}`)],
  [MetricType.TENANT_PAGE_VISIBLE_P95, tenantPageP95(FRONTEND_VISIBLE_COLUMN)],
  [MetricType.TENANT_PAGE_LONG_FRAME_P95, tenantPageP95(FRONTEND_LONG_FRAME_COLUMN)],
  [MetricType.TENANT_PAGE_REQUEST_COUNT_P95, tenantPageP95(FRONTEND_REQUEST_COUNT_COLUMN)],
  [MetricType.TENANT_PAGE_LOAD_COUNT, { aggregate: 'count(*)', minLoads: 1 }],
  [MetricType.TENANT_PAGE_ABORTED_RATE, { aggregate: `100 * avg(${FRONTEND_IS_ABORTED_COLUMN}::int)`, minLoads: MIN_TENANT_PAGE_LOADS }],
  [MetricType.TENANT_PAGE_P50, { aggregate: `quantile_cont(${FRONTEND_DURATION_COLUMN}, 0.5)`, minLoads: MIN_TENANT_PAGE_LOADS }],
  [MetricType.TENANT_PAGE_P90, { aggregate: `quantile_cont(${FRONTEND_DURATION_COLUMN}, 0.9)`, minLoads: MIN_TENANT_PAGE_LOADS }],
  [MetricType.TENANT_PAGE_P95, { aggregate: durationP95, minLoads: MIN_TENANT_PAGE_LOADS }],
  [MetricType.TENANT_PAGE_P95_RATIO, { aggregate: `100 * ${durationP95} / nullif(page_value, 0)`, pageAggregate: durationP95, minLoads: MIN_TENANT_PAGE_LOADS }],
  [MetricType.TENANT_PAGE_SLOW_RATE, { aggregate: `100 * avg((${FRONTEND_DURATION_COLUMN} > ${SLOW_LOAD_MS})::int)`, minLoads: MIN_TENANT_PAGE_LOADS }],
  [MetricType.TENANT_PAGE_ACCOUNT_COUNT, { aggregate: `count(DISTINCT ${identityIds(IdentityType.ACCOUNT)})`, minLoads: 1 }],
]);
