import { Injectable } from '@nestjs/common';
import { type AnalysisSchema, PlatformType } from '@tomato/constants';
import type { JiraTemplateView } from '@tomato/types';
import type { PlatformTemplate } from '../../generated/client';
import { SaveJiraTemplateDto } from './dto/save-jira-template.dto';
import { PlatformsRepository } from './platforms.repository';
import type { JiraTemplateSettings } from './platforms.types';

const EMPTY_TEMPLATE_SETTINGS: JiraTemplateSettings = { issueType: '', labels: [], parentKey: '' };

@Injectable()
export class JiraTemplatesService {
  constructor(private readonly platformsRepository: PlatformsRepository) {}

  async findAll(): Promise<JiraTemplateView[]> {
    return (await this.platformsRepository.findTemplates(PlatformType.JIRA)).map((template) => this.toView(template));
  }

  async save(schema: AnalysisSchema, { summary, description, ...settings }: SaveJiraTemplateDto): Promise<JiraTemplateView> {
    return this.toView(await this.platformsRepository.upsertTemplate(PlatformType.JIRA, schema, { summary, description, settings: settings satisfies JiraTemplateSettings }));
  }

  remove(schema: AnalysisSchema): Promise<void> {
    return this.platformsRepository.deleteTemplate(PlatformType.JIRA, schema);
  }

  /** The Jira fields of each schema with a template */
  async findSettingsBySchema(): Promise<Map<string, JiraTemplateSettings>> {
    const templates = await this.platformsRepository.findTemplates(PlatformType.JIRA);
    return new Map(templates.map((template) => [template.schema, this.toSettings(template)]));
  }

  /** Only the template fields, so settings of older templates are left out */
  private toSettings({ settings }: PlatformTemplate): JiraTemplateSettings {
    const { issueType, labels, parentKey } = { ...EMPTY_TEMPLATE_SETTINGS, ...(settings as Partial<JiraTemplateSettings>) };
    return { issueType, labels, parentKey };
  }

  private toView(template: PlatformTemplate): JiraTemplateView {
    return {
      schema: template.schema as AnalysisSchema,
      summary: template.summary,
      description: template.description,
      ...this.toSettings(template),
      updatedAt: template.updatedAt.toISOString(),
    };
  }
}
