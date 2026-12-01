import { Injectable } from '@nestjs/common';
import { MAX_JIRA_DESCRIPTION_LENGTH, MAX_JIRA_SUMMARY_LENGTH, PlatformFeature, PlatformType } from '@tomato/constants';
import type { JiraExportResult, PlatformLinkView } from '@tomato/types';
import { IssuesService } from '../issues/issues.service';
import { ExportJiraIssuesDto } from './dto/export-jira-issues.dto';
import { markdownToJiraWiki } from './jira-wiki';
import { JiraClient } from './jira.client';
import { PlatformsService } from './platforms.service';

/** Jira summaries are one line */
const toSummary = (text: string) => text.replace(/\s+/g, ' ').trim().slice(0, MAX_JIRA_SUMMARY_LENGTH);

@Injectable()
export class JiraExportService {
  constructor(
    private readonly platformsService: PlatformsService,
    private readonly issuesService: IssuesService,
    private readonly jiraClient: JiraClient,
  ) {}

  /** One Jira issue per issue subject: subjects already exported keep their ticket */
  async exportIssues({ issues }: ExportJiraIssuesDto): Promise<JiraExportResult[]> {
    const { connection, settings } = await this.platformsService.findJiraFor(PlatformFeature.ISSUE_CREATE);
    const targets = await this.issuesService.findExportTargets(
      issues.map(({ issueId }) => issueId),
      PlatformType.JIRA,
    );
    const linkBySubject = new Map<string, PlatformLinkView>();
    const results: JiraExportResult[] = [];
    for (const { issueId, summary, description } of issues) {
      const { issueSubjectId, link } = targets.get(issueId)!;
      const existing = link ?? linkBySubject.get(issueSubjectId);
      if (existing) {
        results.push({ issueId, key: existing.key, url: existing.url, isCreated: false });
        continue;
      }
      const created = await this.jiraClient.createIssue(connection, {
        ...settings,
        summary: toSummary(summary),
        description: markdownToJiraWiki(description).slice(0, MAX_JIRA_DESCRIPTION_LENGTH),
      });
      const createdLink = { platformType: PlatformType.JIRA, ...created };
      await this.issuesService.saveLink(issueSubjectId, createdLink);
      linkBySubject.set(issueSubjectId, createdLink);
      results.push({ issueId, ...created, isCreated: true });
    }
    return results;
  }
}
