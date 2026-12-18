import { describe, expect, it } from 'vitest';
import { findTimeTokens, parseTimeText } from './time-parser';

const now = new Date(2026, 11, 3, 8, 15);
const local = (month: number, day: number, hours = 0, minutes = 0, year = 2026) =>
  new Date(year, month - 1, day, hours, minutes);

describe('parseTimeText', () => {
  it('returns no date for a text without time info', () => {
    expect(parseTimeText('Write report', now)).toEqual({ text: 'Write report', date: null, tokens: [] });
  });

  it.each([
    ['Send invoice 22/11', 'Send invoice', local(11, 22, 8, 15)],
    ['Send invoice 22-11-2027', 'Send invoice', local(11, 22, 8, 15, 2027)],
    ['Pay rent on 5/1/27', 'Pay rent', local(1, 5, 8, 15, 2027)],
  ])('detects a date in %s and uses the current time', (input, text, date) => {
    expect(parseTimeText(input, now)).toMatchObject({ text, date });
  });

  it.each([
    ['Standup 12:20', 'Standup', local(12, 3, 12, 20)],
    ['Call client at 3pm', 'Call client', local(12, 3, 15)],
    ['Review at 9:05am', 'Review', local(12, 3, 9, 5)],
  ])('detects a time in %s', (input, text, date) => {
    expect(parseTimeText(input, now)).toMatchObject({ text, date });
  });

  it.each([
    ['Buy milk tomorrow', 'Buy milk', local(12, 4, 8, 15)],
    ['Check mail today', 'Check mail', local(12, 3, 8, 15)],
    ['Sync team yesterday', 'Sync team', local(12, 2, 8, 15)],
    ['Fix bug now', 'Fix bug', now],
  ])('detects a relative word in %s and uses the current time', (input, text, date) => {
    expect(parseTimeText(input, now)).toMatchObject({ text, date });
  });

  it.each([
    ['Standup friday', 'Standup', local(12, 4, 8, 15)],
    ['Standup on Monday', 'Standup', local(12, 7, 8, 15)],
    ['Retro wednesday 16:00', 'Retro', local(12, 9, 16)],
    ['Review thursday', 'Review', local(12, 3, 8, 15)],
    ['Deploy saturday + 2h', 'Deploy', local(12, 5, 10, 15)],
  ])('detects a weekday in %s as its next day, today included', (input, text, date) => {
    expect(parseTimeText(input, now)).toMatchObject({ text, date });
  });

  it('keeps the connector of a relative word in its token', () => {
    expect(findTimeTokens('Call by tomorrow', now)).toEqual([{ start: 5, end: 16 }]);
  });

  it('combines a date or word with a time', () => {
    expect(parseTimeText('Demo 22/12 14:00', now)).toMatchObject({ text: 'Demo', date: local(12, 22, 14) });
    expect(parseTimeText('Tomorrow review PR 10:00', now)).toMatchObject({ text: 'review PR', date: local(12, 4, 10) });
  });

  it.each([
    ['Deploy now + 2d', 'Deploy', local(12, 5, 8, 15)],
    ['Deploy Now + 2 day', 'Deploy', local(12, 5, 8, 15)],
    ['Deploy now+3 days', 'Deploy', local(12, 6, 8, 15)],
    ['Backup yesterday - 8h', 'Backup', local(12, 2, 0, 15)],
    ['Call now + 30 min', 'Call', local(12, 3, 8, 45)],
    ['Call now - 15m', 'Call', local(12, 3, 8)],
    ['Review today + 1w', 'Review', local(12, 10, 8, 15)],
    ['Review tomorrow + 2 hours', 'Review', local(12, 4, 10, 15)],
  ])('adds or subtracts an offset after a relative word in %s', (input, text, date) => {
    expect(parseTimeText(input, now)).toMatchObject({ text, date });
  });

  it.each([
    ['Standup 8:00 + 30min', 'Standup', local(12, 3, 8, 30)],
    ['Call at 3pm - 15m', 'Call', local(12, 3, 14, 45)],
    ['Demo tomorrow 14:00 - 2h', 'Demo', local(12, 4, 12)],
    ['Demo 22/12 23:30 + 1h', 'Demo', local(12, 23, 0, 30)],
  ])('adds or subtracts an offset after a time in %s', (input, text, date) => {
    expect(parseTimeText(input, now)).toMatchObject({ text, date });
  });

  it('applies the offsets of a word and of a time together', () => {
    expect(parseTimeText('Demo 14:00 + 30m tomorrow - 2h', now)).toMatchObject({ text: 'Demo', date: local(12, 4, 12, 30) });
    expect(findTimeTokens('Demo tomorrow 14:00 - 2h', now)).toEqual([
      { start: 5, end: 13 },
      { start: 14, end: 24 },
    ]);
  });

  it('keeps an offset without a word or time in the text', () => {
    expect(parseTimeText('Call + 30min', now)).toMatchObject({ text: 'Call + 30min', date: null });
  });

  it('keeps an offset with an unknown unit in the text', () => {
    expect(parseTimeText('Ship now + 2 years', now)).toMatchObject({ text: 'Ship + 2 years', date: now });
    expect(parseTimeText('Ship now + 2dx', now)).toMatchObject({ text: 'Ship + 2dx', date: now });
  });

  it('ignores invalid dates and times', () => {
    expect(parseTimeText('Ticket 31/02', now).date).toBeNull();
    expect(parseTimeText('Ticket 25:00', now).date).toBeNull();
    expect(parseTimeText('Ticket 13pm', now).date).toBeNull();
  });

  it('does not match time words inside other words', () => {
    expect(parseTimeText('Read the nowhere man', now).date).toBeNull();
    expect(parseTimeText('Snow report', now).date).toBeNull();
  });

  it('returns an empty text when only time info is given', () => {
    expect(parseTimeText('Tomorrow', now)).toMatchObject({ text: '', date: local(12, 4, 8, 15) });
  });
});

describe('findTimeTokens', () => {
  it('returns the ranges of the detected time info', () => {
    expect(findTimeTokens('Demo 22/12 at 14:00 tomorrow', now)).toEqual([
      { start: 5, end: 10 },
      { start: 11, end: 19 },
      { start: 20, end: 28 },
    ]);
  });

  it('keeps the tokens apart when a time comes before a date', () => {
    expect(findTimeTokens('Demo 14:00 22/12', now)).toEqual([
      { start: 5, end: 10 },
      { start: 11, end: 16 },
    ]);
  });

  it('covers the offset in the token of its word', () => {
    expect(findTimeTokens('Deploy now + 2d', now)).toEqual([{ start: 7, end: 15 }]);
  });

  it('ignores invalid dates', () => {
    expect(findTimeTokens('Ticket 31/02', now)).toEqual([]);
  });
});
