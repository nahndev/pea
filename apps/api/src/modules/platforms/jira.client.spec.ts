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
