import { ErrorCode, PlatformFeature, PlatformType } from '@tomato/constants';
import { IssuesService } from '../issues/issues.service';
import { JiraExportService } from './jira-export.service';
import { JiraTemplatesService } from './jira-templates.service';
import { JiraClient } from './jira.client';
import { PlatformsService } from './platforms.service';

const CONNECTION = { url: 'https://pea.atlassian.net', email: 'dev@pea.test', apiToken: 'token' };
const API_TEMPLATE = { issueType: 'Bug', labels: ['perf'], parentKey: '' };
const BUG_TEMPLATE = { issueType: 'Task', labels: ['bug'], parentKey: 'PEA-1' };
const browse = (key: string) => `https://pea.atlassian.net/browse/${key}`;
const page = (issueId: string) => `https://pea.test/analyses/a-1/issues/${issueId}`;
const input = (issueId: string, summary = 'Slow', description = '') => ({ issueId, summary, description, url: page(issueId) });

describe('JiraExportService', () => {
  let platformsService: jest.Mocked<Pick<PlatformsService, 'findJiraFor'>>;
  let issuesService: jest.Mocked<Pick<IssuesService, 'findExportTargets' | 'saveLink'>>;
  let jiraTemplatesService: jest.Mocked<Pick<JiraTemplatesService, 'findSettingsBySchema'>>;
  let jiraClient: jest.Mocked<Pick<JiraClient, 'createIssue' | 'createRemoteLink' | 'findIssueByRemoteLink'>>;
  let service: JiraExportService;

  beforeEach(() => {
    platformsService = { findJiraFor: jest.fn().mockResolvedValue({ connection: CONNECTION, settings: { projectKey: 'PEA' } }) };
    issuesService = { findExportTargets: jest.fn(), saveLink: jest.fn() };
    jiraTemplatesService = {
      findSettingsBySchema: jest.fn().mockResolvedValue(
        new Map([
          ['API', API_TEMPLATE],
          ['BUG', BUG_TEMPLATE],
        ]),
      ),
    };
    let next = 10;
    jiraClient = {
      createIssue: jest.fn().mockImplementation(() => {
        const key = `PEA-${next++}`;
        return Promise.resolve({ key, url: browse(key) });
      }),
      createRemoteLink: jest.fn().mockResolvedValue(undefined),
      findIssueByRemoteLink: jest.fn().mockResolvedValue(null),
    };
    service = new JiraExportService(
      platformsService as unknown as PlatformsService,
      issuesService as unknown as IssuesService,
      jiraTemplatesService as unknown as JiraTemplatesService,
      jiraClient as unknown as JiraClient,
    );
  });

  it('creates one Jira issue per issue subject, linked to the issue page, and keeps the existing ones', async () => {
    issuesService.findExportTargets.mockResolvedValue(
      new Map([
        ['i-1', { issueSubjectId: 'is-1', schema: 'API', link: null }],
        ['i-2', { issueSubjectId: 'is-2', schema: 'API', link: { platformType: PlatformType.JIRA, key: 'PEA-9', url: browse('PEA-9') } }],
        ['i-3', { issueSubjectId: 'is-1', schema: 'API', link: null }],
      ]),
    );

    const results = await service.exportIssues({
      issues: [input('i-1', '[Slow API]\n GET /cart', '**Subject**\n\n```\nGET [1]\n```'), input('i-2'), input('i-3')],
    });

    expect(platformsService.findJiraFor).toHaveBeenCalledWith(PlatformFeature.ISSUE_CREATE);
    expect(jiraClient.createIssue).toHaveBeenCalledTimes(1);
    expect(jiraClient.createIssue).toHaveBeenCalledWith(CONNECTION, {
      projectKey: 'PEA',
      ...API_TEMPLATE,
      summary: '[Slow API] GET /cart',
      description: '*Subject*\n\n{noformat}\nGET [1]\n{noformat}',
    });
    expect(jiraClient.findIssueByRemoteLink).toHaveBeenCalledTimes(1);
    expect(jiraClient.findIssueByRemoteLink).toHaveBeenCalledWith(CONNECTION, ['pea:issue-subject:is-1', page('i-1')]);
    expect(jiraClient.createRemoteLink).toHaveBeenCalledWith(CONNECTION, 'PEA-10', {
      globalId: 'pea:issue-subject:is-1',
      url: page('i-1'),
      title: '[Slow API] GET /cart',
    });
    expect(issuesService.saveLink).toHaveBeenCalledWith('is-1', { platformType: PlatformType.JIRA, key: 'PEA-10', url: browse('PEA-10') });
    expect(results).toEqual([
      { issueId: 'i-1', key: 'PEA-10', url: browse('PEA-10'), isCreated: true },
      { issueId: 'i-2', key: 'PEA-9', url: browse('PEA-9'), isCreated: false },
      { issueId: 'i-3', key: 'PEA-10', url: browse('PEA-10'), isCreated: false },
    ]);
  });

  it('reuses the Jira issue found by remote link when the saved link is missing', async () => {
    issuesService.findExportTargets.mockResolvedValue(new Map([['i-1', { issueSubjectId: 'is-1', schema: 'API', link: null }]]));
    jiraClient.findIssueByRemoteLink.mockResolvedValue({ key: 'PEA-3', url: browse('PEA-3') });

    await expect(service.exportIssues({ issues: [input('i-1')] })).resolves.toEqual([{ issueId: 'i-1', key: 'PEA-3', url: browse('PEA-3'), isCreated: false }]);
    expect(jiraClient.createIssue).not.toHaveBeenCalled();
    expect(issuesService.saveLink).toHaveBeenCalledWith('is-1', { platformType: PlatformType.JIRA, key: 'PEA-3', url: browse('PEA-3') });
  });

  it('uses the issue type, labels and epic of the schema template', async () => {
    issuesService.findExportTargets.mockResolvedValue(new Map([['i-1', { issueSubjectId: 'is-1', schema: 'BUG', link: null }]]));

    await service.exportIssues({ issues: [input('i-1')] });

    expect(jiraClient.createIssue.mock.calls[0][1]).toEqual({ projectKey: 'PEA', ...BUG_TEMPLATE, summary: 'Slow', description: '' });
  });

  it('throws PLATFORM_TEMPLATE_MISSING before creating anything when a schema has no template', async () => {
    issuesService.findExportTargets.mockResolvedValue(
      new Map([
        ['i-1', { issueSubjectId: 'is-1', schema: 'API', link: null }],
        ['i-2', { issueSubjectId: 'is-2', schema: 'QUERY', link: null }],
      ]),
    );

    await expect(service.exportIssues({ issues: [input('i-1'), input('i-2')] })).rejects.toMatchObject({ response: { code: ErrorCode.PLATFORM_TEMPLATE_MISSING } });
    expect(jiraClient.createIssue).not.toHaveBeenCalled();
  });

  it('keeps the created issue when the link to the issue page fails', async () => {
    issuesService.findExportTargets.mockResolvedValue(new Map([['i-1', { issueSubjectId: 'is-1', schema: 'API', link: null }]]));
    jiraClient.createRemoteLink.mockRejectedValue(new Error('nope'));

    await expect(service.exportIssues({ issues: [input('i-1')] })).resolves.toEqual([{ issueId: 'i-1', key: 'PEA-10', url: browse('PEA-10'), isCreated: true }]);
    expect(issuesService.saveLink).toHaveBeenCalled();
  });

  it('cuts the summary to the Jira limit', async () => {
    issuesService.findExportTargets.mockResolvedValue(new Map([['i-1', { issueSubjectId: 'is-1', schema: 'API', link: null }]]));

    await service.exportIssues({ issues: [input('i-1', 'a'.repeat(300))] });

    expect(jiraClient.createIssue.mock.calls[0][1].summary).toHaveLength(255);
  });

  it('sends Jira markup as is', async () => {
    issuesService.findExportTargets.mockResolvedValue(new Map([['i-1', { issueSubjectId: 'is-1', schema: 'API', link: null }]]));

    await service.exportIssues({ issues: [{ ...input('i-1', 'Slow', '*Bold* {color:#de350b}red{color}'), descriptionFormat: 'wiki' }] });

    expect(jiraClient.createIssue.mock.calls[0][1].description).toBe('*Bold* {color:#de350b}red{color}');
  });
});
