import { IssueSortField, IssueSubjectStatus, RuleType } from '@tomato/constants';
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

/** Values are `IssueExportRow` keys, in CSV column order */
export const IssueExportField = {
  TITLE: 'title',
  RULE: 'rule',
  SEVERITY: 'severity',
  STATUS: 'status',
  COUNT: 'count',
  RAISED: 'raised',
  DETAILS: 'detail',
  SUBJECT: 'subject',
} as const;

export type IssueExportField = (typeof IssueExportField)[keyof typeof IssueExportField];

export const ISSUE_EXPORT_FIELDS = Object.values(IssueExportField);

export const ISSUE_EXPORT_FIELD_LABEL: Record<IssueExportField, string> = {
  [IssueExportField.TITLE]: 'Title',
  [IssueExportField.RULE]: 'Rule',
  [IssueExportField.SEVERITY]: 'Severity',
  [IssueExportField.STATUS]: 'Status',
  [IssueExportField.COUNT]: 'Count',
  [IssueExportField.RAISED]: 'Raised',
  [IssueExportField.DETAILS]: 'Details',
  [IssueExportField.SUBJECT]: 'Subject',
};

export const DEFAULT_ISSUE_EXPORT_FIELDS: readonly IssueExportField[] = [
  IssueExportField.TITLE,
  IssueExportField.RULE,
  IssueExportField.DETAILS,
  IssueExportField.SUBJECT,
];

/** Followed by the analysis id */
export const ISSUE_SELECTION_STORAGE_PREFIX = 'pea-issue-selection:';

export const ISSUE_SORT_FIELD_LABEL: Record<IssueSortField, string> = {
  [IssueSortField.SEVERITY]: 'Severity',
  [IssueSortField.RULE]: 'Rule',
  [IssueSortField.DESCRIPTION]: 'Details',
  [IssueSortField.STATUS]: 'Status',
  [IssueSortField.ISSUE_COUNT]: 'Count',
  [IssueSortField.CREATED_AT]: 'Raised',
};

export const DEFAULT_SORT = 'default';

/** Kinds of text an issue description is split into, each formatted on its own */
export const DescriptionTokenType = {
  TEXT: 'text',
  NUMBER: 'number',
  MEASURE: 'measure',
  ENDPOINT: 'endpoint',
  PATH: 'path',
  CLASS: 'class',
  CODE_LINE: 'code_line',
} as const;

export type DescriptionTokenType = (typeof DescriptionTokenType)[keyof typeof DescriptionTokenType];

/** How an issue subject is shown in its card */
export const SubjectFormat = {
  SQL: 'sql',
  API: 'api',
  LOG: 'log',
  TEXT: 'text',
} as const;

export type SubjectFormat = (typeof SubjectFormat)[keyof typeof SubjectFormat];
