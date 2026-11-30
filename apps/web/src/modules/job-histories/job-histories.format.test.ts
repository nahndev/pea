import { describe, expect, it } from 'vitest';
import { formatRunDuration } from './job-histories.format';

describe('formatRunDuration', () => {
  it('formats the time between start and end', () => {
    expect(formatRunDuration('2026-11-30T01:00:00.000Z', '2026-11-30T01:00:02.500Z')).toBe('2.5 s');
  });

  it('is null while running', () => {
    expect(formatRunDuration('2026-11-30T01:00:00.000Z', null)).toBeNull();
  });
});
