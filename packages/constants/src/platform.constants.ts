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

export const MAX_JIRA_TEMPLATE_SUMMARY_LENGTH = 1000;

/** A rich text template is stored as editor JSON, longer than the Jira description it gives */
export const MAX_JIRA_TEMPLATE_DESCRIPTION_LENGTH = 200_000;

/** Markup of an exported Jira description; `WIKI` is sent as is */
export const JiraDescriptionFormat = {
  MARKDOWN: 'markdown',
  WIKI: 'wiki',
} as const;

export type JiraDescriptionFormat = (typeof JiraDescriptionFormat)[keyof typeof JiraDescriptionFormat];

/** `PROJ-123` */
export const JIRA_ISSUE_KEY_PATTERN = /^[A-Z][A-Z0-9_]*-\d+$/;

/** `{{key}}` tokens of a Jira template, filled from the exported issue */
export const IssueTemplatePlaceholder = {
  TITLE: 'title',
  DETAILS: 'details',
  RULE: 'rule',
  SEVERITY: 'severity',
  STATUS: 'status',
  COUNT: 'count',
  RAISED: 'raised',
  SUBJECT: 'subject',
  URL: 'url',
} as const;

export type IssueTemplatePlaceholder = (typeof IssueTemplatePlaceholder)[keyof typeof IssueTemplatePlaceholder];
