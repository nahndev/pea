import { PlatformFeature } from '@tomato/constants';
import { describe, expect, it } from 'vitest';
import { jiraPlatformSchema, parseLabels } from './platforms.schemas';

const valid = {
  url: 'https://pea.atlassian.net',
  email: 'dev@pea.test',
  apiToken: 'token',
  isActive: true,
  features: [PlatformFeature.ISSUE_CREATE],
  projectKey: 'PEA',
  issueType: 'Bug',
  labels: 'perf, backend',
};

const messages = (input: unknown) => {
  const result = jiraPlatformSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map(({ path, message }) => `${path.join('.')}:${message}`);
};

describe('jiraPlatformSchema', () => {
  it('trims the URL and splits the labels', () => {
    expect(jiraPlatformSchema.parse({ ...valid, url: ' https://pea.atlassian.net/ ' })).toEqual({
      ...valid,
      url: 'https://pea.atlassian.net',
      labels: ['perf', 'backend'],
    });
  });

  it('keeps the saved token when left empty', () => {
    expect(jiraPlatformSchema.parse({ ...valid, apiToken: ' ' }).apiToken).toBeUndefined();
  });

  it('requires an https URL', () => {
    expect(messages({ ...valid, url: 'http://pea.atlassian.net' })).toEqual(['url:invalid_url']);
    expect(messages({ ...valid, url: '' })).toEqual(['url:required']);
  });

  it('requires a project and an issue type', () => {
    expect(messages({ ...valid, projectKey: '', issueType: ' ' })).toEqual(['projectKey:required_project', 'issueType:required_issue_type']);
  });

  it('rejects an invalid email', () => {
    expect(messages({ ...valid, email: 'dev' })).toEqual(['email:invalid_email']);
  });

  it('limits the labels', () => {
    expect(messages({ ...valid, labels: Array.from({ length: 21 }, (_, i) => `l${i}`).join(' ') })).toEqual(['labels:too_many_labels']);
  });
});

describe('parseLabels', () => {
  it('splits on commas and spaces without duplicates', () => {
    expect(parseLabels(' perf,backend  perf\nslow ')).toEqual(['perf', 'backend', 'slow']);
    expect(parseLabels('')).toEqual([]);
  });
});
