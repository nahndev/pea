export const Permission = {
  REPO_VIEW: 'repo:view',
  REPO_ANALYSIS: 'repo:analysis',
  REPO_DELETE: 'repo:delete',
  MANAGER_RULE: 'manager:rule',
  MANAGER_CONDITION: 'manager:condition',
  MANAGER_METRIC: 'manager:metric',
  MANAGER_USER: 'manager:user',
  MANAGER_RESOURCE: 'manager:resource',
  MANAGER_JOB: 'manager:job',
  MANAGER_PLATFORM: 'manager:platform',
  MANAGER_IDENTITY: 'manager:identity',
  MANAGER_NETWORK: 'manager:network',
  MANAGER_TODO: 'manager:todo',
} as const;

export type Permission = (typeof Permission)[keyof typeof Permission];
