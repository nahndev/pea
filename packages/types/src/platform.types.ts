import type { PlatformFeature, PlatformType } from '@tomato/constants';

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
  issueType: string;
  labels: string[];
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

/** `description` is Markdown, converted to Jira markup by the API */
export interface JiraIssueInput {
  issueId: string;
  summary: string;
  description: string;
}
