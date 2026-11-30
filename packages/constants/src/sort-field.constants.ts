export const RepoSortField = {
  NAME: 'name',
  ANALYSIS_COUNT: 'analysisCount',
  LATEST_ANALYSIS_AT: 'latestAnalysisAt',
} as const;

export type RepoSortField = (typeof RepoSortField)[keyof typeof RepoSortField];

export const AnalysisSortField = {
  TITLE: 'title',
  CREATED_AT: 'createdAt',
  STATUS: 'status',
  ISSUE_COUNT: 'issueCount',
} as const;

export type AnalysisSortField = (typeof AnalysisSortField)[keyof typeof AnalysisSortField];

export const IssueSortField = {
  SEVERITY: 'severity',
  RULE: 'rule',
  DESCRIPTION: 'description',
  STATUS: 'status',
  ISSUE_COUNT: 'issueCount',
  CREATED_AT: 'createdAt',
} as const;

export type IssueSortField = (typeof IssueSortField)[keyof typeof IssueSortField];

export const MetricResultSortField = {
  METRIC: 'metric',
  SUBJECT: 'subject',
  VALUE: 'value',
  UNIT: 'unit',
} as const;

export type MetricResultSortField = (typeof MetricResultSortField)[keyof typeof MetricResultSortField];

export const MetricHistorySortField = {
  ANALYSIS: 'analysis',
  REPO: 'repo',
  SUBJECT: 'subject',
  VALUE: 'value',
  CREATED_AT: 'createdAt',
} as const;

export type MetricHistorySortField = (typeof MetricHistorySortField)[keyof typeof MetricHistorySortField];

export const MetricSortField = {
  TYPE: 'type',
  DESCRIPTION: 'description',
  UNIT: 'unit',
  STATUS: 'status',
} as const;

export type MetricSortField = (typeof MetricSortField)[keyof typeof MetricSortField];

export const RuleSortField = {
  DESCRIPTION: 'description',
  SEVERITY: 'severity',
  TYPE: 'type',
} as const;

export type RuleSortField = (typeof RuleSortField)[keyof typeof RuleSortField];

export const ConditionSortField = {
  METRIC: 'metric',
  THRESHOLD: 'threshold',
  STATUS: 'status',
} as const;

export type ConditionSortField = (typeof ConditionSortField)[keyof typeof ConditionSortField];

export const DatabaseSortField = {
  NAME: 'name',
  ADDRESS: 'address',
  ANALYSIS_COUNT: 'analysisCount',
  UPDATED_AT: 'updatedAt',
} as const;

export type DatabaseSortField = (typeof DatabaseSortField)[keyof typeof DatabaseSortField];

export const UserSortField = {
  NAME: 'name',
  USERNAME: 'username',
  GROUP: 'group',
  CREATED_AT: 'createdAt',
} as const;

export type UserSortField = (typeof UserSortField)[keyof typeof UserSortField];

export const GroupSortField = {
  NAME: 'name',
  PERMISSION_COUNT: 'permissionCount',
  USER_COUNT: 'userCount',
} as const;

export type GroupSortField = (typeof GroupSortField)[keyof typeof GroupSortField];

export const LogSourceSortField = {
  NAME: 'name',
  FILE_PATTERN: 'filePattern',
  JOB_COUNT: 'jobCount',
  UPDATED_AT: 'updatedAt',
} as const;

export type LogSourceSortField = (typeof LogSourceSortField)[keyof typeof LogSourceSortField];

export const JobSortField = {
  NAME: 'name',
  CRON_EXPRESSION: 'cronExpression',
  TASK_COUNT: 'taskCount',
  IS_ACTIVE: 'isActive',
  UPDATED_AT: 'updatedAt',
} as const;

export type JobSortField = (typeof JobSortField)[keyof typeof JobSortField];
