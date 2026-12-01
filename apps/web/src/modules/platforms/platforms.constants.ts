import { PlatformFeature, PlatformType } from '@tomato/constants';

export const PLATFORM_LABEL: Record<PlatformType, string> = {
  [PlatformType.JIRA]: 'Jira',
};

export const PLATFORM_FEATURE_OPTIONS: { value: PlatformFeature; label: string; description: string }[] = [
  { value: PlatformFeature.ISSUE_CREATE, label: 'Create issues', description: 'Adds Export to Jira to the issues page: one Jira issue per selected issue.' },
];

export const JIRA_API_TOKEN_URL = 'https://id.atlassian.com/manage-profile/security/api-tokens';

export const JIRA_FIELD_ERRORS: Record<string, string> = {
  required: 'This field is required.',
  too_long: 'Must be at most 255 characters.',
  too_long_url: 'Must be at most 1024 characters.',
  invalid_url: 'Use an https URL, e.g. https://your-site.atlassian.net.',
  invalid_email: 'Enter a valid email.',
  too_long_token: 'Must be at most 1024 characters.',
  required_project: 'Pick a project.',
  required_issue_type: 'Pick an issue type.',
  too_long_label: 'Each label must be at most 255 characters.',
  too_many_labels: 'Use at most 20 labels.',
  invalid: 'This value is not valid.',
};
