import { toLogTime } from './log-time';

describe('toLogTime', () => {
  const runAt = new Date('2026-11-20T00:30:00.000Z');

  it('keeps the run time without offset', () => {
    expect(toLogTime(runAt, 0, 0)).toEqual(runAt);
  });

  it('goes back days and hours', () => {
    expect(toLogTime(runAt, -2, 0).toISOString()).toBe('2026-11-18T00:30:00.000Z');
    expect(toLogTime(runAt, 0, -1).toISOString()).toBe('2026-11-19T23:30:00.000Z');
    expect(toLogTime(runAt, -1, -3).toISOString()).toBe('2026-11-18T21:30:00.000Z');
  });

  it('moves days across months', () => {
    expect(toLogTime(new Date('2026-12-01T10:00:00.000Z'), -1, 0).toISOString()).toBe('2026-11-30T10:00:00.000Z');
  });
});
