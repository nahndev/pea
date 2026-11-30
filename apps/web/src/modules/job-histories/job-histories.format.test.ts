import { describe, expect, it } from 'vitest';
import { jobHistoryListParamsSchema } from './job-histories.schemas';
import { formatRunDuration, toStartedRange } from './job-histories.format';

describe('formatRunDuration', () => {
  it('formats the time between start and end', () => {
    expect(formatRunDuration('2026-11-30T01:00:00.000Z', '2026-11-30T01:00:02.500Z')).toBe('2.5 s');
  });

  it('is null while running', () => {
    expect(formatRunDuration('2026-11-30T01:00:00.000Z', null)).toBeNull();
  });
});

describe('toStartedRange', () => {
  it('starts at the local start of `from` and ends before the day after `to`', () => {
    expect(toStartedRange('2026-11-29', '2026-11-30')).toEqual({
      from: new Date(2026, 10, 29).toISOString(),
      to: new Date(2026, 11, 1).toISOString(),
    });
  });

  it('keeps an open side', () => {
    expect(toStartedRange(undefined, undefined)).toEqual({ from: undefined, to: undefined });
  });
});

describe('jobHistoryListParamsSchema', () => {
  it('drops invalid filters', () => {
    expect(jobHistoryListParamsSchema.parse({ page: '0', jobId: 'x', status: 'NOPE', from: '30/11/2026' })).toEqual({ page: 1 });
  });
});
