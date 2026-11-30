import { LogSourceType } from '@tomato/constants';
import { describe, expect, it } from 'vitest';
import { logSourceSchema } from './log-sources.schemas';

const messages = (input: unknown) => {
  const result = logSourceSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map(({ path, message }) => `${path.join('.')}:${message}`);
};

const valid = {
  name: 'Frontend performance',
  type: LogSourceType.LOCAL_FILE,
  filePattern: '/var/www/var/log/frontend_performance/prod-{date}.log',
  dateFormat: 'Y-m-d',
  timeFormat: 'H-i-s',
};

describe('logSourceSchema', () => {
  it('falls back to the Monolog formats when left empty', () => {
    expect(logSourceSchema.parse({ ...valid, dateFormat: ' ', timeFormat: '' })).toEqual(valid);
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
