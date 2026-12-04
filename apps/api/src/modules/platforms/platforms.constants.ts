export const JIRA_REQUEST_TIMEOUT_MS = 15_000;

export const JIRA_PROJECT_PAGE_SIZE = 50;

/** Stops listing projects after this many pages */
export const MAX_JIRA_PROJECT_PAGES = 20;

/** Remote link id of the Jira issue of an issue subject, so a re-export finds it in Jira */
export const toJiraRemoteLinkId = (issueSubjectId: string) => `pea:issue-subject:${issueSubjectId}`;
