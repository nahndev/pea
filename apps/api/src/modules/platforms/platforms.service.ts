import { BadRequestException, Injectable, UnprocessableEntityException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '@tomato/config';
import { ErrorCode, type PlatformFeature, PlatformType } from '@tomato/constants';
import type { JiraConnectionCheck, JiraIssueSummary, JiraPlatformView, PlatformSummary } from '@tomato/types';
import type { Platform } from '../../generated/client';
import { decryptSecret, encryptSecret, toSecretKey } from '../../common/crypto/secret';
import { CheckJiraConnectionDto } from './dto/check-jira-connection.dto';
import { SaveJiraPlatformDto } from './dto/save-jira-platform.dto';
import { JiraClient } from './jira.client';
import { PlatformsRepository } from './platforms.repository';
import type { JiraConnection, JiraSettings } from './platforms.types';

const EMPTY_JIRA_SETTINGS: JiraSettings = { projectKey: '' };

@Injectable()
export class PlatformsService {
  private readonly secretKey: Buffer | null;

  constructor(
    private readonly platformsRepository: PlatformsRepository,
    private readonly jiraClient: JiraClient,
    configService: ConfigService<Env, true>,
  ) {
    const secret = configService.get('SECRET_KEY', { infer: true });
    this.secretKey = secret ? toSecretKey(secret) : null;
  }

  async findAll(): Promise<PlatformSummary[]> {
    return (await this.platformsRepository.findAll()).map((platform) => this.toSummary(platform));
  }

  async findJira(): Promise<JiraPlatformView> {
    return this.toJiraView(await this.platformsRepository.findByType(PlatformType.JIRA));
  }

  async saveJira({ apiToken, isActive, features, projectKey, ...target }: SaveJiraPlatformDto): Promise<JiraPlatformView> {
    const encrypted = apiToken ? this.encrypt(apiToken) : this.savedToken(await this.platformsRepository.findByType(PlatformType.JIRA), target);
    const data = { ...target, apiToken: encrypted, isActive, features, settings: { projectKey } satisfies JiraSettings };
    return this.toJiraView(await this.platformsRepository.upsert(PlatformType.JIRA, data, data));
  }

  async checkJira({ apiToken, ...target }: CheckJiraConnectionDto): Promise<JiraConnectionCheck> {
    const token = apiToken ?? this.decrypt(this.savedToken(await this.platformsRepository.findByType(PlatformType.JIRA), target));
    return { projects: await this.jiraClient.searchProjects({ ...target, apiToken: token }) };
  }

  /** The active Jira with `feature` turned on */
  async findJiraFor(feature: PlatformFeature): Promise<{ connection: JiraConnection; settings: JiraSettings }> {
    const platform = await this.platformsRepository.findByType(PlatformType.JIRA);
    if (!platform?.isActive) throw new UnprocessableEntityException({ code: ErrorCode.PLATFORM_NOT_CONFIGURED });
    if (!platform.features.includes(feature)) throw new UnprocessableEntityException({ code: ErrorCode.PLATFORM_FEATURE_DISABLED });
    return { connection: this.toConnection(platform), settings: this.toJiraSettings(platform) };
  }

  /** A Jira issue of the saved connection, active or not */
  async findJiraIssue(key: string): Promise<JiraIssueSummary> {
    const platform = await this.platformsRepository.findByType(PlatformType.JIRA);
    if (!platform) throw new UnprocessableEntityException({ code: ErrorCode.PLATFORM_NOT_CONFIGURED });
    return this.jiraClient.findIssue(this.toConnection(platform), key);
  }

  private toConnection({ url, email, apiToken }: Platform): JiraConnection {
    return { url, email, apiToken: this.decrypt(apiToken) };
  }

  /** The saved token is reused only for the same URL and email, so it is never sent elsewhere */
  private savedToken(platform: Platform | null, { url, email }: { url: string; email: string }): string {
    if (!platform || platform.url !== url || platform.email !== email) throw new BadRequestException({ code: ErrorCode.PLATFORM_API_TOKEN_REQUIRED });
    return platform.apiToken;
  }

  private encrypt(text: string): string {
    return encryptSecret(text, this.requireSecretKey());
  }

  /** A token saved with another `SECRET_KEY` must be entered again */
  private decrypt(encrypted: string): string {
    const key = this.requireSecretKey();
    try {
      return decryptSecret(encrypted, key);
    } catch {
      throw new BadRequestException({ code: ErrorCode.PLATFORM_API_TOKEN_REQUIRED });
    }
  }

  private requireSecretKey(): Buffer {
    if (!this.secretKey) throw new UnprocessableEntityException({ code: ErrorCode.SECRET_KEY_MISSING });
    return this.secretKey;
  }

  private toSummary({ type, isActive, features }: Platform): PlatformSummary {
    return { type: type as PlatformType, isActive, features: features as PlatformFeature[] };
  }

  private toJiraSettings({ settings }: Platform): JiraSettings {
    return { projectKey: (settings as Partial<JiraSettings>).projectKey ?? EMPTY_JIRA_SETTINGS.projectKey };
  }

  private toJiraView(platform: Platform | null): JiraPlatformView {
    if (!platform) {
      return { type: PlatformType.JIRA, isActive: false, features: [], isConfigured: false, url: '', email: '', hasApiToken: false, ...EMPTY_JIRA_SETTINGS, updatedAt: null };
    }
    return {
      ...this.toSummary(platform),
      ...this.toJiraSettings(platform),
      isConfigured: true,
      url: platform.url,
      email: platform.email,
      hasApiToken: Boolean(platform.apiToken),
      updatedAt: platform.updatedAt.toISOString(),
    };
  }
}
