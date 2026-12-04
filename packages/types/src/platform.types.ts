import type { AnalysisSchema, JiraDescriptionFormat, PlatformFeature, PlatformType } from '@tomato/constants';

/** Enough for the issues page to know which exports to offer */
export interface PlatformSummary {
  type: PlatformType;
  isActive: boolean;
  features: PlatformFeature[];
}

/** The API token is write-only */
export interface JiraPlatformView extends PlatformSummary {
  isConfigured: boolean;
  url: string;
  email: string;
  hasApiToken: boolean;
  projectKey: string;
  updatedAt: string | null;
}

export interface JiraProject {
  key: string;
  name: string;
  issueTypes: string[];
}

export interface JiraConnectionCheck {
  projects: JiraProject[];
}

export interface PlatformLinkView {
  platformType: PlatformType;
  key: string;
  url: string;
}

export interface JiraExportResult {
  issueId: string;
  key: string;
  url: string;
  /** False when the issue subject was already exported */
  isCreated: boolean;
}

/** `description` is Markdown converted to Jira markup by the API, or Jira markup with `WIKI` */
export interface JiraIssueInput {
  issueId: string;
  summary: string;
  description: string;
  descriptionFormat?: JiraDescriptionFormat;
  /** The issue page, linked from the Jira issue */
  url: string;
}

/** A Jira issue found by key, e.g. the epic of a template */
export interface JiraIssueSummary {
  key: string;
  summary: string;
  issueType: string;
}

/** The Jira issue of a schema, created in the platform project */
export interface JiraTemplateView {
  schema: AnalysisSchema;
  /** With `{{placeholder}}` tokens */
  summary: string;
  /** Rich text editor JSON with placeholders */
  description: string;
  issueType: string;
  labels: string[];
  /** The epic, e.g. `PROJ-123` */
  parentKey: string;
  updatedAt: string;
}
