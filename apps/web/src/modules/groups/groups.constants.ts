import { Permission } from '@tomato/constants';

export const GROUP_FIELD_ERRORS: Record<string, string> = {
  required: 'This field is required.',
  too_long: 'Must be at most 255 characters.',
  invalid: 'This value is not valid.',
};

export const PERMISSION_SECTIONS: { title: string; permissions: { value: Permission; description: string }[] }[] = [
  {
    title: 'Repositories',
    permissions: [
      { value: Permission.REPO_VIEW, description: 'See repositories, analyses, issues and metric results.' },
      { value: Permission.REPO_ANALYSIS, description: 'Create repositories, run analyses, change the status of issues and export them to Jira.' },
      { value: Permission.REPO_DELETE, description: 'Delete repositories and analyses.' },
    ],
  },
  {
    title: 'Settings',
    permissions: [
      { value: Permission.MANAGER_RULE, description: 'Manage rules.' },
      { value: Permission.MANAGER_CONDITION, description: 'Manage conditions.' },
      { value: Permission.MANAGER_METRIC, description: 'Manage metrics and the chart settings.' },
      { value: Permission.MANAGER_IDENTITY, description: 'Manage identities: the ids seen in the logs (tenants, accounts) and their aliases.' },
    ],
  },
  {
    title: 'Automation',
    permissions: [
      { value: Permission.MANAGER_RESOURCE, description: 'Manage resources, where jobs load their log files from.' },
      { value: Permission.MANAGER_JOB, description: 'Manage scheduled jobs. Picking a resource in a job needs only this permission.' },
    ],
  },
  {
    title: 'Integrations',
    permissions: [{ value: Permission.MANAGER_PLATFORM, description: 'Set up Jira: connection, API token, project, issue type, labels and features.' }],
  },
  {
    title: 'Personal',
    permissions: [{ value: Permission.MANAGER_TODO, description: 'Keep a personal todo list with tags; only its owner sees it.' }],
  },
  {
    title: 'System',
    permissions: [{ value: Permission.MANAGER_NETWORK, description: 'See the network speed of the system to other locations.' }],
  },
  {
    title: 'Administration',
    permissions: [{ value: Permission.MANAGER_USER, description: 'Manage users and groups, including their permissions.' }],
  },
];
