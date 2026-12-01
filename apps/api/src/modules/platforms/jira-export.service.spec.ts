import { PlatformFeature, PlatformType } from '@tomato/constants';
import { IssuesService } from '../issues/issues.service';
import { JiraExportService } from './jira-export.service';
import { JiraClient } from './jira.client';
import { PlatformsService } from './platforms.service';

const CONNECTION = { url: 'https://pea.atlassian.net', email: 'dev@pea.test', apiToken: 'token' };
const SETTINGS = { projectKey: 'PEA', issueType: 'Bug', labels: ['perf'] };
const browse = (key: string) => `https://pea.atlassian.net/browse/${key}`;

describe('JiraExportService', () => {
  let platformsService: jest.Mocked<Pick<PlatformsService, 'findJiraFor'>>;
  let issuesService: jest.Mocked<Pick<IssuesService, 'findExportTargets' | 'saveLink'>>;
  let jiraClient: jest.Mocked<Pick<JiraClient, 'createIssue'>>;
  let service: JiraExportService;

  beforeEach(() => {
    platformsService = { findJiraFor: jest.fn().mockResolvedValue({ connection: CONNECTION, settings: SETTINGS }) };
    issuesService = { findExportTargets: jest.fn(), saveLink: jest.fn() };
    let next = 1;
    jiraClient = {
      createIssue: jest.fn().mockImplementation(() => {
        const key = `PEA-${next++}`;
        return Promise.resolve({ key, url: browse(key) });
      }),
    };
    service = new JiraExportService(
      platformsService as unknown as PlatformsService,
      issuesService as unknown as IssuesService,
      jiraClient as unknown as JiraClient,
    );
  });

  it('creates one Jira issue per issue subject and keeps the existing ones', async () => {
    issuesService.findExportTargets.mockResolvedValue(
      new Map([
        ['i-1', { issueSubjectId: 'is-1', link: null }],
        ['i-2', { issueSubjectId: 'is-2', link: { platformType: PlatformType.JIRA, key: 'PEA-9', url: browse('PEA-9') } }],
        ['i-3', { issueSubjectId: 'is-1', link: null }],
      ]),
    );

    const results = await service.exportIssues({
      issues: [
        { issueId: 'i-1', summary: '[Slow API]\n GET /cart', description: '**Subject**\n\n```\nGET [1]\n```' },
        { issueId: 'i-2', summary: 'Already exported', description: '' },
        { issueId: 'i-3', summary: 'Same subject', description: '' },
      ],
    });

    expect(platformsService.findJiraFor).toHaveBeenCalledWith(PlatformFeature.ISSUE_CREATE);
    expect(jiraClient.createIssue).toHaveBeenCalledTimes(1);
    expect(jiraClient.createIssue).toHaveBeenCalledWith(CONNECTION, {
      ...SETTINGS,
      summary: '[Slow API] GET /cart',
      description: '*Subject*\n\n{noformat}\nGET [1]\n{noformat}',
    });
    expect(issuesService.saveLink).toHaveBeenCalledWith('is-1', { platformType: PlatformType.JIRA, key: 'PEA-1', url: browse('PEA-1') });
    expect(results).toEqual([
      { issueId: 'i-1', key: 'PEA-1', url: browse('PEA-1'), isCreated: true },
      { issueId: 'i-2', key: 'PEA-9', url: browse('PEA-9'), isCreated: false },
      { issueId: 'i-3', key: 'PEA-1', url: browse('PEA-1'), isCreated: false },
    ]);
  });

  it('cuts the summary to the Jira limit', async () => {
    issuesService.findExportTargets.mockResolvedValue(new Map([['i-1', { issueSubjectId: 'is-1', link: null }]]));

    await service.exportIssues({ issues: [{ issueId: 'i-1', summary: 'a'.repeat(300), description: '' }] });

    expect(jiraClient.createIssue.mock.calls[0][1].summary).toHaveLength(255);
  });
});
