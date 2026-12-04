export const SortTable = {
  REPOS: 'repos',
  ANALYSES: 'analyses',
  ISSUES: 'issues',
  METRICS: 'metrics',
  METRIC_RESULTS: 'metric-results',
  METRIC_HISTORY: 'metric-history',
  RULES: 'rules',
  CONDITIONS: 'conditions',
  USERS: 'users',
  GROUPS: 'groups',
  RESOURCES: 'resources',
  JOBS: 'jobs',
  IDENTITIES: 'identities',
} as const;
export type SortTable = (typeof SortTable)[keyof typeof SortTable];

export const ORDERING_COOKIE_PREFIX = 'pea-ordering-';

export const ORDERING_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/** Sort select value of the API's own order */
export const DEFAULT_SORT = 'default';
