export const PlatformType = {
  JIRA: 'JIRA',
} as const;

export type PlatformType = (typeof PlatformType)[keyof typeof PlatformType];

export const PlatformFeature = {
  ISSUE_CREATE: 'issue:create',
} as const;

export type PlatformFeature = (typeof PlatformFeature)[keyof typeof PlatformFeature];

export const MAX_PLATFORM_URL_LENGTH = 1024;

export const MAX_PLATFORM_TOKEN_LENGTH = 1024;

export const MAX_JIRA_LABELS = 20;

export const MAX_JIRA_LABEL_LENGTH = 255;

/** Jira labels cannot contain spaces */
export const JIRA_LABEL_PATTERN = /^\S+$/;

export const MAX_JIRA_SUMMARY_LENGTH = 255;

/** Jira rejects longer descriptions */
export const MAX_JIRA_DESCRIPTION_LENGTH = 32767;

/** Issues per `Export to Jira` request; the web sends bigger selections in batches */
export const MAX_JIRA_EXPORT_ISSUES = 10;
