import { RuleType } from '@tomato/constants';
import { API_METRIC_DURATION_COLUMN, API_METRIC_RESPONSE_BYTES_COLUMN, API_METRIC_STATUS_CODE_COLUMN } from '../files/api-metric-requests';
import { BUG_LOG_IS_CRITICAL_COLUMN } from '../files/bug-log-events';
import {
  FRONTEND_DURATION_COLUMN,
  FRONTEND_IS_ABORTED_COLUMN,
  FRONTEND_LONG_FRAME_COLUMN,
  FRONTEND_REQUEST_COUNT_COLUMN,
  FRONTEND_VISIBLE_COLUMN,
} from '../files/frontend-page-loads';
import type { ErrorGroupRule, LatencyStat, PageRule, RateDefinition, RepeatedQueryRow, RepeatedQueryRule, RuleConfig } from './rules.types';

export const DEFAULT_MIN_REQUESTS = 10;
export const ROUTE_PERCENTILE = 0.95;
/** Issues created per bug rule, most frequent first */
export const MAX_BUG_ISSUES = 100;
/** Issues created per frontend rule, worst first */
export const MAX_FRONTEND_ISSUES = 100;
/** Issues created per N+1 rule, worst first */
export const MAX_N_PLUS_ONE_ISSUES = 100;
export const MAX_ISSUE_MESSAGE_LENGTH = 200;
export const BYTES_PER_KB = 1024;
export const KB_PER_MB = 1000;

export const SERVER_ERROR_CONDITION = `${API_METRIC_STATUS_CODE_COLUMN} BETWEEN 500 AND 599`;
const CLIENT_ERROR_CONDITION = `${API_METRIC_STATUS_CODE_COLUMN} BETWEEN 400 AND 499`;

export const LATENCY_STAT_BY_RULE_TYPE: ReadonlyMap<string, LatencyStat> = new Map([
  [RuleType.P50_FAILURE, { label: 'P50', sql: (column: string) => `quantile_cont(${column}, 0.5)` }],
  [RuleType.P90_FAILURE, { label: 'P90', sql: (column: string) => `quantile_cont(${column}, 0.9)` }],
  [RuleType.P95_FAILURE, { label: 'P95', sql: (column: string) => `quantile_cont(${column}, 0.95)` }],
  [RuleType.P99_FAILURE, { label: 'P99', sql: (column: string) => `quantile_cont(${column}, 0.99)` }],
  [RuleType.AVG_LATENCY, { label: 'Average', sql: (column: string) => `avg(${column})` }],
  [RuleType.MAX_LATENCY, { label: 'Max', sql: (column: string) => `max(${column})` }],
]);

export const RATE_BY_RULE_TYPE: ReadonlyMap<string, RateDefinition> = new Map([
  [
    RuleType.SLOW_REQUEST_RATE,
    {
      label: ({ thresholdMs }: { thresholdMs?: number }) => `Slow request rate (>${thresholdMs}ms)`,
      condition: ({ thresholdMs }: { thresholdMs?: number }) =>
        typeof thresholdMs === 'number' ? `${API_METRIC_DURATION_COLUMN} > ${thresholdMs}` : null,
    },
  ],
  [RuleType.ERROR_RATE, { label: () => '5xx error rate', condition: () => SERVER_ERROR_CONDITION }],
  [RuleType.CLIENT_ERROR_RATE, { label: () => '4xx error rate', condition: () => CLIENT_ERROR_CONDITION }],
  [
    RuleType.LARGE_RESPONSE_RATE,
    {
      label: ({ maxKb }: { maxKb?: number }) => `Large response rate (>${maxKb} KB)`,
      condition: ({ maxKb }: { maxKb?: number }) =>
        typeof maxKb === 'number' ? `${API_METRIC_RESPONSE_BYTES_COLUMN} > ${maxKb * BYTES_PER_KB}` : null,
    },
  ],
]);

export const ERROR_GROUP_RULE_BY_TYPE: ReadonlyMap<string, ErrorGroupRule> = new Map([
  [RuleType.CRITICAL_ERROR, { condition: BUG_LOG_IS_CRITICAL_COLUMN, describe: (count: number) => `${count} critical occurrences` }],
  [RuleType.FREQUENT_ERROR, { condition: 'true', describe: (count: number) => `Raised ${count} times` }],
]);

const p95 = (column: string) => `quantile_cont(${column}, 0.95)`;

export const PAGE_RULE_BY_TYPE: ReadonlyMap<string, PageRule> = new Map([
  [
    RuleType.SLOW_PAGE,
    { value: p95(FRONTEND_DURATION_COLUMN), limit: 'thresholdMs', describe: (value: number, limit: number) => `P95 load ${value.toFixed(1)}ms exceeds threshold ${limit}ms` },
  ],
  [
    RuleType.SLOW_VISIBLE_PAGE,
    { value: p95(FRONTEND_VISIBLE_COLUMN), limit: 'thresholdMs', describe: (value: number, limit: number) => `P95 visible after ${value.toFixed(1)}ms exceeds threshold ${limit}ms` },
  ],
  [
    RuleType.LONG_FRAME_PAGE,
    { value: p95(FRONTEND_LONG_FRAME_COLUMN), limit: 'thresholdMs', describe: (value: number, limit: number) => `P95 long frames ${value.toFixed(1)}ms exceed threshold ${limit}ms` },
  ],
  [
    RuleType.CHATTY_PAGE,
    { value: p95(FRONTEND_REQUEST_COUNT_COLUMN), limit: 'maxRequests', describe: (value: number, limit: number) => `P95 ${value.toFixed(1)} requests per load exceeds ${limit}` },
  ],
  [
    RuleType.ABORTED_PAGE,
    { value: `100 * avg(${FRONTEND_IS_ABORTED_COLUMN}::int)`, limit: 'maxPercent', describe: (value: number, limit: number) => `${value.toFixed(1)}% of loads aborted, above ${limit}%` },
  ],
]);

const onEndpoints = (count: number) => `${count} endpoint${count === 1 ? '' : 's'}`;

/** Aggregates per statement: `detections` (requests), `max_repeats`, `endpoints` */
export const REPEATED_QUERY_RULE_BY_TYPE: ReadonlyMap<string, RepeatedQueryRule> = new Map([
  [
    RuleType.N_PLUS_ONE_QUERY,
    {
      value: 'detections',
      limit: 'minCount',
      isStrict: false,
      describe: ({ detections, maxRepeats, endpoints }: RepeatedQueryRow) =>
        `Repeated in ${detections} requests on ${onEndpoints(endpoints)}, up to ${maxRepeats} times per request`,
    },
  ],
  [
    RuleType.HEAVY_N_PLUS_ONE,
    {
      value: 'max_repeats',
      limit: 'maxRepeats',
      isStrict: true,
      describe: ({ maxRepeats, worstEndpoint }: RepeatedQueryRow, limit: number) =>
        `Ran ${maxRepeats} times in one request${worstEndpoint ? ` of ${worstEndpoint}` : ''}, above ${limit}`,
    },
  ],
]);

export const CONFIG_FIELDS_BY_RULE_TYPE: Readonly<Record<RuleType, readonly (keyof RuleConfig)[]>> = {
  [RuleType.P50_FAILURE]: ['thresholdMs'],
  [RuleType.P90_FAILURE]: ['thresholdMs'],
  [RuleType.P95_FAILURE]: ['thresholdMs'],
  [RuleType.P99_FAILURE]: ['thresholdMs'],
  [RuleType.AVG_LATENCY]: ['thresholdMs'],
  [RuleType.MAX_LATENCY]: ['thresholdMs'],
  [RuleType.SLOW_REQUEST_RATE]: ['thresholdMs', 'maxPercent'],
  [RuleType.ERROR_RATE]: ['maxPercent'],
  [RuleType.CLIENT_ERROR_RATE]: ['maxPercent'],
  [RuleType.SLOW_ROUTE]: ['thresholdMs', 'minRequests'],
  [RuleType.SLOW_API]: ['thresholdMs'],
  [RuleType.ROUTE_ERROR_RATE]: ['maxPercent', 'minRequests'],
  [RuleType.LARGE_RESPONSE]: ['maxKb'],
  [RuleType.LARGE_RESPONSE_RATE]: ['maxKb', 'maxPercent'],
  [RuleType.CRITICAL_ERROR]: ['minCount'],
  [RuleType.FREQUENT_ERROR]: ['minCount'],
  [RuleType.ERROR_ENDPOINT]: ['minCount'],
  [RuleType.SLOW_PAGE]: ['thresholdMs', 'minLoads'],
  [RuleType.SLOW_VISIBLE_PAGE]: ['thresholdMs', 'minLoads'],
  [RuleType.LONG_FRAME_PAGE]: ['thresholdMs', 'minLoads'],
  [RuleType.CHATTY_PAGE]: ['maxRequests', 'minLoads'],
  [RuleType.ABORTED_PAGE]: ['maxPercent', 'minLoads'],
  [RuleType.N_PLUS_ONE_QUERY]: ['minCount'],
  [RuleType.HEAVY_N_PLUS_ONE]: ['maxRepeats'],
  [RuleType.N_PLUS_ONE_ENDPOINT]: ['minCount'],
};
