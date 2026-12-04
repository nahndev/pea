import { PlatformFeature } from '@tomato/constants';
import { describe, expect, it } from 'vitest';
import { jiraPlatformSchema, jiraTemplateSchema, parseLabels } from './platforms.schemas';

const valid = {
  url: 'https://pea.atlassian.net',
  email: 'dev@pea.test',
  apiToken: 'token',
  isActive: true,
  features: [PlatformFeature.ISSUE_CREATE],
  projectKey: 'PEA',
};

const messages = (input: unknown) => {
  const result = jiraPlatformSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map(({ path, message }) => `${path.join('.')}:${message}`);
};

describe('jiraPlatformSchema', () => {
  it('trims the URL', () => {
    expect(jiraPlatformSchema.parse({ ...valid, url: ' https://pea.atlassian.net/ ' })).toEqual({ ...valid, url: 'https://pea.atlassian.net' });
  });

  it('keeps the saved token when left empty', () => {
    expect(jiraPlatformSchema.parse({ ...valid, apiToken: ' ' }).apiToken).toBeUndefined();
  });

  it('requires an https URL', () => {
    expect(messages({ ...valid, url: 'http://pea.atlassian.net' })).toEqual(['url:invalid_url']);
    expect(messages({ ...valid, url: '' })).toEqual(['url:required']);
  });

  it('requires a project', () => {
    expect(messages({ ...valid, projectKey: ' ' })).toEqual(['projectKey:required_project']);
  });

  it('rejects an invalid email', () => {
    expect(messages({ ...valid, email: 'dev' })).toEqual(['email:invalid_email']);
  });
});

describe('parseLabels', () => {
  it('splits on commas and spaces without duplicates', () => {
    expect(parseLabels(' perf,backend  perf\nslow ')).toEqual(['perf', 'backend', 'slow']);
    expect(parseLabels('')).toEqual([]);
  });
});

describe('jiraTemplateSchema', () => {
  const template = { summary: ' [Bug] {{title}} ', description: '{{details}}', issueType: 'Bug', labels: ['bug'], parentKey: ' BUG-1 ' };
  const templateMessages = (input: unknown) => {
    const result = jiraTemplateSchema.safeParse(input);
    return result.success ? [] : result.error.issues.map(({ path, message }) => `${path.join('.')}:${message}`);
  };

  it('trims the summary and epic', () => {
    expect(jiraTemplateSchema.parse(template)).toEqual({ ...template, summary: '[Bug] {{title}}', parentKey: 'BUG-1' });
  });

  it('needs a summary, an issue type, labels without spaces and an issue key as epic', () => {
    expect(templateMessages({ ...template, summary: ' ', issueType: '', labels: ['a b'], parentKey: 'bug 1' })).toEqual([
      'summary:required_summary',
      'issueType:required_issue_type',
      'labels.0:invalid_label',
      'parentKey:invalid_parent_key',
    ]);
  });

  it('limits the labels', () => {
    expect(templateMessages({ ...template, labels: Array.from({ length: 21 }, (_, index) => `l${index}`) })).toEqual(['labels:too_many_labels']);
  });
});
