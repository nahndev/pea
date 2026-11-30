export const Permission = {
  REPO_VIEW: 'repo:view',
  REPO_ANALYSIS: 'repo:analysis',
  REPO_DELETE: 'repo:delete',
  MANAGER_RULE: 'manager:rule',
  MANAGER_CONDITION: 'manager:condition',
  MANAGER_METRIC: 'manager:metric',
  MANAGER_DATABASE: 'manager:database',
  MANAGER_USER: 'manager:user',
  MANAGER_LOG_SOURCE: 'manager:log-source',
  MANAGER_JOB: 'manager:job',
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];
