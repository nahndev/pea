import { BadGatewayException, Injectable, Logger, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { ErrorCode } from '@tomato/constants';
import type { JiraIssueSummary, JiraProject } from '@tomato/types';
import { JIRA_PROJECT_PAGE_SIZE, JIRA_REQUEST_TIMEOUT_MS, MAX_JIRA_PROJECT_PAGES } from './platforms.constants';
import type { JiraConnection, JiraCreatedIssue, JiraIssueFields, JiraRemoteLink } from './platforms.types';

interface JiraProjectPage {
  values: { key: string; name: string; issueTypes?: { name: string; subtask: boolean }[] }[];
  isLast: boolean;
}

/** Jira Cloud REST API v2, basic auth with email + API token */
@Injectable()
export class JiraClient {
  private readonly logger = new Logger(JiraClient.name);

  async searchProjects(connection: JiraConnection): Promise<JiraProject[]> {
    const projects: JiraProject[] = [];
    for (let page = 0; page < MAX_JIRA_PROJECT_PAGES; page++) {
      const params = new URLSearchParams({ expand: 'issueTypes', startAt: String(page * JIRA_PROJECT_PAGE_SIZE), maxResults: String(JIRA_PROJECT_PAGE_SIZE) });
      const { values, isLast } = await this.request<JiraProjectPage>(connection, `/rest/api/2/project/search?${params}`);
      projects.push(
        ...values.map(({ key, name, issueTypes = [] }) => ({
          key,
          name,
          issueTypes: issueTypes.filter(({ subtask }) => !subtask).map((type) => type.name),
        })),
      );
      if (isLast || values.length === 0) break;
    }
    return projects;
  }

  async createIssue(connection: JiraConnection, { projectKey, issueType, labels, summary, description, parentKey }: JiraIssueFields): Promise<JiraCreatedIssue> {
    const fields = { project: { key: projectKey }, issuetype: { name: issueType }, summary, description, labels, ...(parentKey ? { parent: { key: parentKey } } : {}) };
    const { key } = await this.request<{ key: string }>(connection, '/rest/api/2/issue', { method: 'POST', body: JSON.stringify({ fields }) });
    return { key, url: this.browseUrl(connection, key) };
  }

  /** `PLATFORM_ISSUE_NOT_FOUND` when missing or hidden from the account */
  async findIssue(connection: JiraConnection, key: string): Promise<JiraIssueSummary> {
    const { key: foundKey, fields } = await this.request<{ key: string; fields: { summary: string; issuetype: { name: string } } }>(
      connection,
      `/rest/api/2/issue/${encodeURIComponent(key)}?fields=summary,issuetype`,
      {},
      ErrorCode.PLATFORM_ISSUE_NOT_FOUND,
    );
    return { key: foundKey, summary: fields.summary, issueType: fields.issuetype.name };
  }

  /** Shows `url` under the issue's links; the same `globalId` updates the link */
  async createRemoteLink(connection: JiraConnection, key: string, { globalId, url, title }: JiraRemoteLink): Promise<void> {
    await this.request(connection, `/rest/api/2/issue/${encodeURIComponent(key)}/remotelink`, {
      method: 'POST',
      body: JSON.stringify({ globalId, object: { url, title } }),
    });
  }

  /** The Jira issue with a remote link of one of `globalIds`, null when none */
  async findIssueByRemoteLink(connection: JiraConnection, globalIds: string[]): Promise<JiraCreatedIssue | null> {
    const ids = globalIds.map((id) => `"${id.replace(/["\\]/g, '\\$&')}"`).join(', ');
    const { issues } = await this.request<{ issues: { key: string }[] }>(connection, '/rest/api/3/search/jql', {
      method: 'POST',
      body: JSON.stringify({ jql: `issue in issuesWithRemoteLinksByGlobalId(${ids})`, fields: ['summary'], maxResults: 1 }),
    });
    const [issue] = issues;
    return issue ? { key: issue.key, url: this.browseUrl(connection, issue.key) } : null;
  }

  private browseUrl({ url }: JiraConnection, key: string): string {
    return `${url}/browse/${encodeURIComponent(key)}`;
  }

  private async request<T>({ url, email, apiToken }: JiraConnection, path: string, init: RequestInit = {}, notFoundCode?: string): Promise<T> {
    const method = init.method ?? 'GET';
    let response: Response;
    try {
      response = await fetch(`${url}${path}`, {
        ...init,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Basic ${Buffer.from(`${email}:${apiToken}`).toString('base64')}`,
        },
        redirect: 'error',
        signal: AbortSignal.timeout(JIRA_REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      this.logger.warn(`Jira ${method} ${path} unreachable: ${String(error)}`);
      throw new BadGatewayException({ code: ErrorCode.PLATFORM_UNREACHABLE });
    }
    if (response.status === 401 || response.status === 403) throw new UnprocessableEntityException({ code: ErrorCode.PLATFORM_AUTH_FAILED });
    if (response.status === 404 && notFoundCode) throw new NotFoundException({ code: notFoundCode });
    try {
      if (response.ok) return (await response.json()) as T;
      this.logger.warn(`Jira ${method} ${path} failed with ${response.status}: ${await response.text()}`);
    } catch (error) {
      this.logger.warn(`Jira ${method} ${path} returned an invalid body: ${String(error)}`);
    }
    throw new BadGatewayException({ code: ErrorCode.PLATFORM_REQUEST_FAILED });
  }
}
