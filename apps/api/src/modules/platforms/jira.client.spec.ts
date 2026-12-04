import { BadGatewayException, UnprocessableEntityException } from '@nestjs/common';
import { ErrorCode } from '@tomato/constants';
import { JiraClient } from './jira.client';

const CONNECTION = { url: 'https://pea.atlassian.net', email: 'dev@pea.test', apiToken: 'token' };

const jsonResponse = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('JiraClient', () => {
  let fetchMock: jest.SpyInstance;
  const client = new JiraClient();

  beforeEach(() => {
    fetchMock = jest.spyOn(global, 'fetch');
    jest.spyOn(client['logger'], 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => jest.restoreAllMocks());

  it('lists every page of projects without sub-task types', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ values: [{ key: 'PEA', name: 'Pea', issueTypes: [{ name: 'Bug', subtask: false }, { name: 'Sub-task', subtask: true }] }], isLast: false }))
      .mockResolvedValueOnce(jsonResponse({ values: [{ key: 'OPS', name: 'Ops' }], isLast: true }));

    await expect(client.searchProjects(CONNECTION)).resolves.toEqual([
      { key: 'PEA', name: 'Pea', issueTypes: ['Bug'] },
      { key: 'OPS', name: 'Ops', issueTypes: [] },
    ]);
    const [url, init] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(url).toBe('https://pea.atlassian.net/rest/api/2/project/search?expand=issueTypes&startAt=50&maxResults=50');
    expect((init.headers as Record<string, string>).Authorization).toBe(`Basic ${Buffer.from('dev@pea.test:token').toString('base64')}`);
  });

  it('creates an issue and links to it', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: '1', key: 'PEA-1' }, 201));

    await expect(
      client.createIssue(CONNECTION, { projectKey: 'PEA', issueType: 'Bug', labels: ['perf'], summary: 'Slow', description: 'Body' }),
    ).resolves.toEqual({ key: 'PEA-1', url: 'https://pea.atlassian.net/browse/PEA-1' });
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(init.body as string)).toEqual({
      fields: { project: { key: 'PEA' }, issuetype: { name: 'Bug' }, summary: 'Slow', description: 'Body', labels: ['perf'] },
    });
  });

  it('finds an issue and maps a missing one to PLATFORM_ISSUE_NOT_FOUND', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ key: 'PEA-1', fields: { summary: 'Performance', issuetype: { name: 'Epic' } } }));
    fetchMock.mockResolvedValueOnce(jsonResponse({ errorMessages: ['missing'] }, 404));

    await expect(client.findIssue(CONNECTION, 'PEA-1')).resolves.toEqual({ key: 'PEA-1', summary: 'Performance', issueType: 'Epic' });
    await expect(client.findIssue(CONNECTION, 'PEA-2')).rejects.toMatchObject({ response: { code: ErrorCode.PLATFORM_ISSUE_NOT_FOUND } });
  });

  it('links an issue to a page', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ id: 1 }, 201));

    await client.createRemoteLink(CONNECTION, 'PEA-1', { globalId: 'pea:issue-subject:is-1', url: 'https://pea.test/i/1', title: 'Slow' });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://pea.atlassian.net/rest/api/2/issue/PEA-1/remotelink');
    expect(JSON.parse(init.body as string)).toEqual({ globalId: 'pea:issue-subject:is-1', object: { url: 'https://pea.test/i/1', title: 'Slow' } });
  });

  it('finds an issue by remote link id', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ issues: [{ id: '1', key: 'PEA-3' }] }));
    fetchMock.mockResolvedValueOnce(jsonResponse({ issues: [] }));

    await expect(client.findIssueByRemoteLink(CONNECTION, ['pea:issue-subject:is-1', 'https://pea.test/i/1'])).resolves.toEqual({
      key: 'PEA-3',
      url: 'https://pea.atlassian.net/browse/PEA-3',
    });
    await expect(client.findIssueByRemoteLink(CONNECTION, ['pea:issue-subject:is-2'])).resolves.toBeNull();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://pea.atlassian.net/rest/api/3/search/jql');
    expect(JSON.parse(init.body as string).jql).toBe('issue in issuesWithRemoteLinksByGlobalId("pea:issue-subject:is-1", "https://pea.test/i/1")');
  });

  it('links the created issue to its epic', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ key: 'PEA-2' }));

    await client.createIssue(CONNECTION, { projectKey: 'PEA', issueType: 'Bug', labels: [], summary: 'Slow', description: '', parentKey: 'PEA-1' });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(init.body as string).fields.parent).toEqual({ key: 'PEA-1' });
  });

  it.each([
    [401, UnprocessableEntityException, ErrorCode.PLATFORM_AUTH_FAILED],
    [403, UnprocessableEntityException, ErrorCode.PLATFORM_AUTH_FAILED],
    [400, BadGatewayException, ErrorCode.PLATFORM_REQUEST_FAILED],
  ])('maps a %i response', async (status, type, code) => {
    fetchMock.mockResolvedValue(jsonResponse({ errorMessages: ['nope'] }, status));

    const result = client.searchProjects(CONNECTION);

    await expect(result).rejects.toBeInstanceOf(type);
    await expect(result).rejects.toMatchObject({ response: { code } });
  });

  it('maps a network failure', async () => {
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    await expect(client.searchProjects(CONNECTION)).rejects.toMatchObject({ response: { code: ErrorCode.PLATFORM_UNREACHABLE } });
  });

  it('maps a body that is not JSON', async () => {
    fetchMock.mockResolvedValue(new Response('<html></html>', { status: 200 }));

    await expect(client.searchProjects(CONNECTION)).rejects.toMatchObject({ response: { code: ErrorCode.PLATFORM_REQUEST_FAILED } });
  });
});
