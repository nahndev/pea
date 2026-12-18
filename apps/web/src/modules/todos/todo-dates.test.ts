import { describe, expect, it } from 'vitest';
import { addDays, describeTimeAgo, findNextTick, formatDay, formatDayTime, nextTimeAgoTick, startOfDay, toRange } from './todo-dates';

const now = new Date(2026, 11, 3, 11, 40);

describe('day helpers', () => {
  it('starts the day at midnight and moves by whole days across months', () => {
    expect(startOfDay(new Date(2026, 11, 3, 8, 15))).toEqual(new Date(2026, 11, 3));
    expect(addDays(new Date(2026, 10, 30), 1)).toEqual(new Date(2026, 11, 1));
    expect(addDays(new Date(2026, 11, 1), -1)).toEqual(new Date(2026, 10, 30));
  });

  it('serializes a range', () => {
    const from = new Date(2026, 11, 3);
    const to = new Date(2026, 11, 4);
    expect(toRange(from, to)).toEqual({ from: from.toISOString(), to: to.toISOString() });
  });
});

describe('findNextTick', () => {
  it('returns the soonest upcoming time, at most the next midnight', () => {
    expect(findNextTick([new Date(2026, 11, 3, 13, 0), new Date(2026, 11, 3, 12, 0)], now)).toEqual(new Date(2026, 11, 3, 12, 0));
    expect(findNextTick([new Date(2026, 11, 3, 9, 0), now], now)).toEqual(new Date(2026, 11, 4));
    expect(findNextTick([new Date(2026, 11, 5, 9, 0)], now)).toEqual(new Date(2026, 11, 4));
  });
});

describe('formatDayTime', () => {
  const at = new Date(2026, 11, 3, 8, 15);

  it('names the nearby days', () => {
    expect(formatDayTime(new Date(2026, 11, 3, 9, 30), at)).toBe('Today 09:30');
    expect(formatDayTime(new Date(2026, 11, 4, 14, 0), at)).toBe('Tomorrow 14:00');
    expect(formatDayTime(new Date(2026, 11, 2, 7, 5), at)).toBe('Yesterday 07:05');
  });

  it('shows the date otherwise, with the year only when it differs', () => {
    expect(formatDayTime(new Date(2026, 11, 22, 10, 0), at)).toBe('22/12 10:00');
    expect(formatDay(new Date(2025, 10, 28), at)).toBe('28/11/2025');
  });
});

describe('describeTimeAgo', () => {
  const at = new Date('2026-10-16T12:00:00Z');

  it.each([
    ['2026-10-16T11:59:40Z', 'just now'],
    ['2026-10-16T11:55:00Z', '5 minutes ago'],
    ['2026-10-15T12:00:00Z', 'yesterday'],
    ['2026-10-02T12:00:00Z', '2 weeks ago'],
  ])('%s -> %s', (date, expected) => {
    expect(describeTimeAgo(new Date(date), at)).toBe(expected);
  });
});

describe('nextTimeAgoTick', () => {
  const at = new Date(2026, 11, 3, 11, 40, 20);

  it('ticks when the count of the unit changes', () => {
    expect(nextTimeAgoTick(new Date(2026, 11, 3, 11, 35, 0), at)).toBe(new Date(2026, 11, 3, 11, 41, 0).getTime());
    expect(nextTimeAgoTick(new Date(2026, 11, 3, 9, 0, 0), at)).toBe(new Date(2026, 11, 3, 12, 0, 0).getTime());
    expect(nextTimeAgoTick(new Date(2026, 11, 3, 14, 0, 0), at)).toBe(new Date(2026, 11, 3, 12, 0, 0).getTime());
  });
});
