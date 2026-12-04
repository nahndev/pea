export interface JiraSettings {
  projectKey: string;
}

export interface JiraConnection {
  url: string;
  email: string;
  apiToken: string;
}

/** The Jira fields of a schema template */
export interface JiraTemplateSettings {
  issueType: string;
  labels: string[];
  /** The epic; empty: none */
  parentKey: string;
}

export interface JiraIssueFields extends JiraSettings {
  issueType: string;
  labels: string[];
  summary: string;
  description: string;
  /** The epic */
  parentKey?: string;
}

export interface JiraRemoteLink {
  /** Stable id to find the Jira issue again, see `toJiraRemoteLinkId` */
  globalId: string;
  url: string;
  title: string;
}

export interface JiraCreatedIssue {
  key: string;
  url: string;
}
