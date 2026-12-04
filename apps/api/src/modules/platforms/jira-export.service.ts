import { Injectable, Logger, UnprocessableEntityException } from '@nestjs/common';
import { ErrorCode, JiraDescriptionFormat, MAX_JIRA_DESCRIPTION_LENGTH, MAX_JIRA_SUMMARY_LENGTH, PlatformFeature, PlatformType } from '@tomato/constants';
import type { JiraExportResult, PlatformLinkView } from '@tomato/types';
import { IssuesService } from '../issues/issues.service';
import { ExportJiraIssuesDto } from './dto/export-jira-issues.dto';
import { markdownToJiraWiki } from './jira-wiki';
import { JiraTemplatesService } from './jira-templates.service';
import { JiraClient } from './jira.client';
import { PlatformsService } from './platforms.service';
import { toJiraRemoteLinkId } from './platforms.constants';
import type { JiraConnection, JiraRemoteLink } from './platforms.types';

/** Jira summaries are one line */
const toSummary = (text: string) => text.replace(/\s+/g, ' ').trim().slice(0, MAX_JIRA_SUMMARY_LENGTH);

@Injectable()
export class JiraExportService {
  private readonly logger = new Logger(JiraExportService.name);

  constructor(
    private readonly platformsService: PlatformsService,
    private readonly issuesService: IssuesService,
    private readonly jiraTemplatesService: JiraTemplatesService,
    private readonly jiraClient: JiraClient,
  ) {}

  /**
   * One Jira issue per issue subject, from its schema template and linked to the issue page. Subjects already exported
   * keep their ticket, found in the saved links or else in Jira by remote link (the saved link is then restored)
   */
  async exportIssues({ issues }: ExportJiraIssuesDto): Promise<JiraExportResult[]> {
    const { connection, settings } = await this.platformsService.findJiraFor(PlatformFeature.ISSUE_CREATE);
    const targets = await this.issuesService.findExportTargets(
      issues.map(({ issueId }) => issueId),
      PlatformType.JIRA,
    );
    const settingsBySchema = await this.jiraTemplatesService.findSettingsBySchema();
    if ([...targets.values()].some(({ schema, link }) => !link && !settingsBySchema.has(schema)))
      throw new UnprocessableEntityException({ code: ErrorCode.PLATFORM_TEMPLATE_MISSING });
    const linkBySubject = new Map<string, PlatformLinkView>();
    const results: JiraExportResult[] = [];
    for (const { issueId, summary, description, descriptionFormat, url } of issues) {
      const { issueSubjectId, schema, link } = targets.get(issueId)!;
      const existing = link ?? linkBySubject.get(issueSubjectId);
      if (existing) {
        results.push({ issueId, key: existing.key, url: existing.url, isCreated: false });
        continue;
      }
      const remoteLinkId = toJiraRemoteLinkId(issueSubjectId);
      const found = await this.jiraClient.findIssueByRemoteLink(connection, [remoteLinkId, url]);
      if (found) {
        const foundLink = { platformType: PlatformType.JIRA, ...found };
        await this.issuesService.saveLink(issueSubjectId, foundLink);
        linkBySubject.set(issueSubjectId, foundLink);
        results.push({ issueId, ...found, isCreated: false });
        continue;
      }
      const { issueType, labels, parentKey } = settingsBySchema.get(schema)!;
      const created = await this.jiraClient.createIssue(connection, {
        projectKey: settings.projectKey,
        issueType,
        labels,
        parentKey,
        summary: toSummary(summary),
        description: (descriptionFormat === JiraDescriptionFormat.WIKI ? description : markdownToJiraWiki(description)).slice(0, MAX_JIRA_DESCRIPTION_LENGTH),
      });
      await this.linkToIssue(connection, created.key, { globalId: remoteLinkId, url, title: toSummary(summary) });
      const createdLink = { platformType: PlatformType.JIRA, ...created };
      await this.issuesService.saveLink(issueSubjectId, createdLink);
      linkBySubject.set(issueSubjectId, createdLink);
      results.push({ issueId, ...created, isCreated: true });
    }
    return results;
  }

  /** The Jira issue is already created, so a failed link is only logged */
  private async linkToIssue(connection: JiraConnection, key: string, remoteLink: JiraRemoteLink): Promise<void> {
    try {
      await this.jiraClient.createRemoteLink(connection, key, remoteLink);
    } catch (error) {
      this.logger.warn(`Jira ${key} not linked to ${remoteLink.url}: ${String(error)}`);
    }
  }
}
