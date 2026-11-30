import { resolvePlaceholders } from './log-file-path';

describe('resolvePlaceholders', () => {
  const at = new Date(2026, 10, 30, 1, 2, 3);

  it('formats {date} and {time} with the log source formats', () => {
    expect(resolvePlaceholders('logs/prod-{date}_{time}.log', { dateFormat: 'Y-m-d', timeFormat: 'H-i-s' }, at)).toBe('logs/prod-2026-11-30_01-02-03.log');
  });

  it('replaces every occurrence', () => {
    expect(resolvePlaceholders('{date}/{date}.log', { dateFormat: 'Ymd', timeFormat: 'His' }, at)).toBe('20261130/20261130.log');
  });
});
