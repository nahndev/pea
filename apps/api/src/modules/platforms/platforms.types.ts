export interface JiraSettings {
  projectKey: string;
  issueType: string;
  labels: string[];
}

export interface JiraConnection {
  url: string;
  email: string;
  apiToken: string;
}

export interface JiraIssueFields extends JiraSettings {
  summary: string;
  description: string;
}

export interface JiraCreatedIssue {
  key: string;
  url: string;
}
