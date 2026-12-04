import { BadRequestException, UnprocessableEntityException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Env } from '@tomato/config';
import { ErrorCode, PlatformFeature, PlatformType } from '@tomato/constants';
import { decryptSecret, encryptSecret, toSecretKey } from '../../common/crypto/secret';
import type { Platform } from '../../generated/client';
import { JiraClient } from './jira.client';
import { PlatformsRepository } from './platforms.repository';
import { PlatformsService } from './platforms.service';

const SECRET = 'a-secret-key-of-at-least-32-characters';
const KEY = toSecretKey(SECRET);
const URL = 'https://pea.atlassian.net';
const EMAIL = 'dev@pea.test';

const platform = (overrides: Partial<Platform> = {}): Platform => ({
  id: 'p-1',
  type: PlatformType.JIRA,
  url: URL,
  email: EMAIL,
  apiToken: encryptSecret('saved-token', KEY),
  isActive: true,
  features: [PlatformFeature.ISSUE_CREATE],
  settings: { projectKey: 'PEA' },
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T01:00:00.000Z'),
  ...overrides,
});

const DTO = { url: URL, email: EMAIL, isActive: true, features: [PlatformFeature.ISSUE_CREATE], projectKey: 'PEA' };

describe('PlatformsService', () => {
  let platformsRepository: jest.Mocked<Pick<PlatformsRepository, 'findAll' | 'findByType' | 'upsert'>>;
  let jiraClient: jest.Mocked<Pick<JiraClient, 'searchProjects' | 'findIssue'>>;

  const createService = (secret: string | undefined = SECRET) =>
    new PlatformsService(
      platformsRepository as unknown as PlatformsRepository,
      jiraClient as unknown as JiraClient,
      { get: () => secret } as unknown as ConfigService<Env, true>,
    );

  beforeEach(() => {
    platformsRepository = { findAll: jest.fn(), findByType: jest.fn(), upsert: jest.fn() };
    jiraClient = { searchProjects: jest.fn().mockResolvedValue([]), findIssue: jest.fn() };
  });

  it('never returns the API token', async () => {
    platformsRepository.findByType.mockResolvedValue(platform());

    const view = await createService().findJira();

    expect(view).toEqual({
      type: PlatformType.JIRA,
      isActive: true,
      features: [PlatformFeature.ISSUE_CREATE],
      isConfigured: true,
      url: URL,
      email: EMAIL,
      hasApiToken: true,
      projectKey: 'PEA',
      updatedAt: '2026-12-01T01:00:00.000Z',
    });
  });

  it('gives an empty Jira when none is saved', async () => {
    platformsRepository.findByType.mockResolvedValue(null);

    await expect(createService().findJira()).resolves.toMatchObject({ isConfigured: false, isActive: false, hasApiToken: false, url: '' });
  });

  describe('saveJira', () => {
    it('encrypts a new API token', async () => {
      platformsRepository.upsert.mockResolvedValue(platform());

      await createService().saveJira({ ...DTO, apiToken: 'new-token' });

      const [type, create] = platformsRepository.upsert.mock.calls[0];
      expect(type).toBe(PlatformType.JIRA);
      expect(create.apiToken).not.toContain('new-token');
      expect(decryptSecret(create.apiToken, KEY)).toBe('new-token');
      expect(create.settings).toEqual({ projectKey: 'PEA' });
    });

    it('keeps the saved token for the same URL and email', async () => {
      const saved = platform();
      platformsRepository.findByType.mockResolvedValue(saved);
      platformsRepository.upsert.mockResolvedValue(saved);

      await createService().saveJira(DTO);

      expect(platformsRepository.upsert.mock.calls[0][1].apiToken).toBe(saved.apiToken);
    });

    it.each([
      ['nothing is saved', null],
      ['the URL changed', platform({ url: 'https://other.atlassian.net' })],
      ['the email changed', platform({ email: 'other@pea.test' })],
    ])('requires a token when %s', async (_, saved) => {
      platformsRepository.findByType.mockResolvedValue(saved);

      await expect(createService().saveJira(DTO)).rejects.toMatchObject({ response: { code: ErrorCode.PLATFORM_API_TOKEN_REQUIRED } });
      expect(platformsRepository.upsert).not.toHaveBeenCalled();
    });

    it('needs SECRET_KEY to save a token', async () => {
      await expect(createService('').saveJira({ ...DTO, apiToken: 'new-token' })).rejects.toMatchObject({
        response: { code: ErrorCode.SECRET_KEY_MISSING },
      });
    });
  });

  describe('checkJira', () => {
    it('lists the projects with the saved token', async () => {
      platformsRepository.findByType.mockResolvedValue(platform());

      await createService().checkJira({ url: URL, email: EMAIL });

      expect(jiraClient.searchProjects).toHaveBeenCalledWith({ url: URL, email: EMAIL, apiToken: 'saved-token' });
    });

    it('asks for the token again when it was saved with another SECRET_KEY', async () => {
      platformsRepository.findByType.mockResolvedValue(platform());

      await expect(createService('another-secret-key-of-32-characters').checkJira({ url: URL, email: EMAIL })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });

  describe('findJiraFor', () => {
    it('gives the connection and settings', async () => {
      platformsRepository.findByType.mockResolvedValue(platform());

      await expect(createService().findJiraFor(PlatformFeature.ISSUE_CREATE)).resolves.toEqual({
        connection: { url: URL, email: EMAIL, apiToken: 'saved-token' },
        settings: { projectKey: 'PEA' },
      });
    });

    it.each([
      ['missing', null, ErrorCode.PLATFORM_NOT_CONFIGURED],
      ['inactive', platform({ isActive: false }), ErrorCode.PLATFORM_NOT_CONFIGURED],
      ['without the feature', platform({ features: [] }), ErrorCode.PLATFORM_FEATURE_DISABLED],
    ])('rejects a Jira %s', async (_, saved, code) => {
      platformsRepository.findByType.mockResolvedValue(saved);

      const result = createService().findJiraFor(PlatformFeature.ISSUE_CREATE);

      await expect(result).rejects.toBeInstanceOf(UnprocessableEntityException);
      await expect(result).rejects.toMatchObject({ response: { code } });
    });
  });

  describe('findJiraIssue', () => {
    it('finds the issue with the saved connection, even when inactive', async () => {
      platformsRepository.findByType.mockResolvedValue(platform({ isActive: false }));
      jiraClient.findIssue.mockResolvedValue({ key: 'PEA-1', summary: 'Performance', issueType: 'Epic' });

      await expect(createService().findJiraIssue('PEA-1')).resolves.toEqual({ key: 'PEA-1', summary: 'Performance', issueType: 'Epic' });
      expect(jiraClient.findIssue).toHaveBeenCalledWith({ url: URL, email: EMAIL, apiToken: 'saved-token' }, 'PEA-1');
    });

    it('needs a saved Jira', async () => {
      platformsRepository.findByType.mockResolvedValue(null);

      await expect(createService().findJiraIssue('PEA-1')).rejects.toMatchObject({ response: { code: ErrorCode.PLATFORM_NOT_CONFIGURED } });
    });
  });
});
