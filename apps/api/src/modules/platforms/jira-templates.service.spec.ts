import { AnalysisSchema, PlatformType } from '@tomato/constants';
import type { PlatformTemplate } from '../../generated/client';
import { JiraTemplatesService } from './jira-templates.service';
import { PlatformsRepository } from './platforms.repository';

const template = (overrides: Partial<PlatformTemplate> = {}): PlatformTemplate => ({
  id: 't-1',
  platformType: PlatformType.JIRA,
  schema: AnalysisSchema.BUG,
  summary: '[Bug] {{title}}',
  description: '{{details}}',
  settings: { issueType: 'Task', labels: ['bug', 'perf'], parentKey: 'BUG-1' },
  createdAt: new Date('2026-12-01T00:00:00.000Z'),
  updatedAt: new Date('2026-12-01T01:00:00.000Z'),
  ...overrides,
});

const DTO = { summary: '[Bug] {{title}}', description: '{{details}}', issueType: 'Task', labels: ['bug'], parentKey: '' };

describe('JiraTemplatesService', () => {
  let platformsRepository: jest.Mocked<Pick<PlatformsRepository, 'findTemplates' | 'upsertTemplate' | 'deleteTemplate'>>;
  let service: JiraTemplatesService;

  beforeEach(() => {
    platformsRepository = { findTemplates: jest.fn(), upsertTemplate: jest.fn(), deleteTemplate: jest.fn() };
    service = new JiraTemplatesService(platformsRepository as unknown as PlatformsRepository);
  });

  it('lists the Jira templates, filling missing settings and dropping unknown ones', async () => {
    platformsRepository.findTemplates.mockResolvedValue([template({ settings: { projectKey: 'BUG', issueType: 'Task' } })]);

    expect(await service.findAll()).toEqual([
      {
        schema: AnalysisSchema.BUG,
        summary: '[Bug] {{title}}',
        description: '{{details}}',
        issueType: 'Task',
        labels: [],
        parentKey: '',
        updatedAt: '2026-12-01T01:00:00.000Z',
      },
    ]);
    expect(platformsRepository.findTemplates).toHaveBeenCalledWith(PlatformType.JIRA);
  });

  it('saves the template of a schema', async () => {
    platformsRepository.upsertTemplate.mockResolvedValue(template());

    await service.save(AnalysisSchema.BUG, DTO);

    expect(platformsRepository.upsertTemplate).toHaveBeenCalledWith(PlatformType.JIRA, AnalysisSchema.BUG, {
      summary: DTO.summary,
      description: DTO.description,
      settings: { issueType: 'Task', labels: ['bug'], parentKey: '' },
    });
  });

  it('removes the template of a schema', async () => {
    await service.remove(AnalysisSchema.API);

    expect(platformsRepository.deleteTemplate).toHaveBeenCalledWith(PlatformType.JIRA, AnalysisSchema.API);
  });

  it('gives the Jira fields of each schema with a template', async () => {
    platformsRepository.findTemplates.mockResolvedValue([template()]);

    const settings = await service.findSettingsBySchema();

    expect(settings.get(AnalysisSchema.BUG)).toEqual({ issueType: 'Task', labels: ['bug', 'perf'], parentKey: 'BUG-1' });
    expect(settings.has(AnalysisSchema.QUERY)).toBe(false);
  });
});
