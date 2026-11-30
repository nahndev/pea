export const SortTable = {
  REPOS: 'repos',
  ANALYSES: 'analyses',
  ISSUES: 'issues',
  METRICS: 'metrics',
  METRIC_RESULTS: 'metric-results',
  METRIC_HISTORY: 'metric-history',
  RULES: 'rules',
  CONDITIONS: 'conditions',
  DATABASES: 'databases',
  USERS: 'users',
  GROUPS: 'groups',
  LOG_SOURCES: 'log-sources',
  JOBS: 'jobs',
} as const;
export type SortTable = (typeof SortTable)[keyof typeof SortTable];

export const ORDERING_COOKIE_PREFIX = 'pea-ordering-';

export const ORDERING_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;
