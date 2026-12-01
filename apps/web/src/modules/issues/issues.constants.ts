import { IssueSubjectStatus, RuleType } from '@tomato/constants';
import type { StatusStyle } from '@/shared/components/status-badge';

export const ISSUE_SUBJECT_STATUS_STYLE: Record<IssueSubjectStatus, StatusStyle> = {
  [IssueSubjectStatus.TO_REVIEW]: { label: 'To review', intent: 'warning' },
  [IssueSubjectStatus.PLANNING]: { label: 'Planning', intent: 'info' },
  [IssueSubjectStatus.IN_PROGRESS]: { label: 'In progress', intent: 'primary' },
  [IssueSubjectStatus.FIXED]: { label: 'Fixed', intent: 'success' },
};

export const RULE_TYPE_LABEL: Record<RuleType, string> = {
  [RuleType.P50_FAILURE]: 'P50 failure',
  [RuleType.P90_FAILURE]: 'P90 failure',
  [RuleType.P95_FAILURE]: 'P95 failure',
  [RuleType.P99_FAILURE]: 'P99 failure',
  [RuleType.AVG_LATENCY]: 'Average latency',
  [RuleType.MAX_LATENCY]: 'Max latency',
  [RuleType.SLOW_REQUEST_RATE]: 'Slow request rate',
  [RuleType.ERROR_RATE]: '5xx error rate',
  [RuleType.CLIENT_ERROR_RATE]: '4xx error rate',
  [RuleType.SLOW_ROUTE]: 'Slow route',
  [RuleType.SLOW_API]: 'Slow API',
  [RuleType.ROUTE_ERROR_RATE]: 'Route 5xx error rate',
  [RuleType.CRITICAL_ERROR]: 'Critical error',
  [RuleType.FREQUENT_ERROR]: 'Frequent error',
  [RuleType.ERROR_ENDPOINT]: 'Endpoint raising errors',
  [RuleType.SLOW_PAGE]: 'Slow page',
  [RuleType.SLOW_VISIBLE_PAGE]: 'Slow first render',
  [RuleType.LONG_FRAME_PAGE]: 'Janky page',
  [RuleType.CHATTY_PAGE]: 'Page with many requests',
  [RuleType.ABORTED_PAGE]: 'Often aborted page',
  [RuleType.N_PLUS_ONE_QUERY]: 'Frequent N+1 query',
  [RuleType.HEAVY_N_PLUS_ONE]: 'Heavy N+1 query',
  [RuleType.N_PLUS_ONE_ENDPOINT]: 'Endpoint with N+1 queries',
};

export const ALL_FILTER = 'all';

export const IssueExportScope = {
  SELECTED: 'selected',
  PAGE: 'page',
  ALL: 'all',
} as const;

export type IssueExportScope = (typeof IssueExportScope)[keyof typeof IssueExportScope];

/** Max `limit` the API accepts */
export const EXPORT_PAGE_SIZE = 100;

/** Followed by the analysis id */
export const ISSUE_SELECTION_STORAGE_PREFIX = 'pea-issue-selection:';
