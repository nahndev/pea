import { ResourceType } from '@tomato/constants';
import { describe, expect, it } from 'vitest';
import { resourceCreateParamsSchema, resourceSchema, toResourceCopy } from './resources.schemas';

const messages = (input: unknown) => {
  const result = resourceSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map(({ path, message }) => `${path.join('.')}:${message}`);
};

const valid = {
  name: 'Frontend performance',
  type: ResourceType.LOCAL_FILE,
  filePattern: '/var/www/var/log/frontend_performance/prod-{date}.log',
  dateFormat: 'Y-m-d',
  timeFormat: 'H-i-s',
};

describe('resourceSchema', () => {
  it('falls back to the Monolog formats when left empty', () => {
    expect(resourceSchema.parse({ ...valid, dateFormat: ' ', timeFormat: '' })).toEqual(valid);
  });

  it('accepts absolute and relative paths', () => {
    expect(messages({ ...valid, filePattern: 'var/log/frontend_performance/dev-{date}.log' })).toEqual([]);
    expect(messages({ ...valid, filePattern: '/var/log/app..old.log' })).toEqual([]);
  });

  it('rejects .. segments and unknown placeholders', () => {
    expect(messages({ ...valid, filePattern: '../log/app.log' })).toEqual(['filePattern:invalid_path']);
    expect(messages({ ...valid, filePattern: 'var/../../etc/app.log' })).toEqual(['filePattern:invalid_path']);
    expect(messages({ ...valid, filePattern: '/var/log/..' })).toEqual(['filePattern:invalid_path']);
    expect(messages({ ...valid, filePattern: '/var/log/app-{day}.log' })).toEqual(['filePattern:invalid_path']);
  });

  it('rejects a format with a slash', () => {
    expect(messages({ ...valid, dateFormat: 'Y/m/d' })).toEqual(['dateFormat:invalid_format']);
  });
});

describe('toResourceCopy', () => {
  it('copies the settings under a new name', () => {
    expect(toResourceCopy(valid)).toEqual({ ...valid, name: 'Frontend performance (copy)' });
  });

  it('keeps a long name within the limit', () => {
    const copy = toResourceCopy({ ...valid, name: 'a'.repeat(255) });
    expect(copy.name).toHaveLength(255);
    expect(messages(copy)).toEqual([]);
  });
});

describe('resourceCreateParamsSchema', () => {
  it('ignores an invalid source id', () => {
    expect(resourceCreateParamsSchema.parse({ from: 'nope' })).toEqual({ from: undefined });
  });
});
