import { BadGatewayException, Injectable, Logger, UnprocessableEntityException } from '@nestjs/common';
import { ErrorCode } from '@tomato/constants';
import type { JiraProject } from '@tomato/types';
import { JIRA_PROJECT_PAGE_SIZE, JIRA_REQUEST_TIMEOUT_MS, MAX_JIRA_PROJECT_PAGES } from './platforms.constants';
import type { JiraConnection, JiraCreatedIssue, JiraIssueFields } from './platforms.types';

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

  async createIssue(connection: JiraConnection, { projectKey, issueType, labels, summary, description }: JiraIssueFields): Promise<JiraCreatedIssue> {
    const { key } = await this.request<{ key: string }>(connection, '/rest/api/2/issue', {
      method: 'POST',
      body: JSON.stringify({ fields: { project: { key: projectKey }, issuetype: { name: issueType }, summary, description, labels } }),
    });
    return { key, url: `${connection.url}/browse/${encodeURIComponent(key)}` };
  }

  private async request<T>({ url, email, apiToken }: JiraConnection, path: string, init: RequestInit = {}): Promise<T> {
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
    try {
      if (response.ok) return (await response.json()) as T;
      this.logger.warn(`Jira ${method} ${path} failed with ${response.status}: ${await response.text()}`);
    } catch (error) {
      this.logger.warn(`Jira ${method} ${path} returned an invalid body: ${String(error)}`);
    }
    throw new BadGatewayException({ code: ErrorCode.PLATFORM_REQUEST_FAILED });
  }
}
