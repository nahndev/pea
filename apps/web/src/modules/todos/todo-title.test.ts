import { describe, expect, it } from 'vitest';
import { findTagTokens, findTitleTokens, normalizeHexColor, normalizeTodoTagName, parseTodoTitle, toTodoDraft } from './todo-title';

const now = new Date(2026, 11, 3, 8, 15);
const local = (month: number, day: number, hours = 0, minutes = 0, year = 2026) => new Date(year, month - 1, day, hours, minutes);

describe('normalizeTodoTagName', () => {
  it('drops the # and lowercases', () => {
    expect(normalizeTodoTagName(' #Design ')).toBe('design');
  });

  it.each([[''], ['#'], ['two words'], [null], ['a'.repeat(51)]])('rejects %j', (value) => {
    expect(normalizeTodoTagName(value)).toBeNull();
  });
});

describe('normalizeHexColor', () => {
  it('expands and lowercases', () => {
    expect(normalizeHexColor('#ABC')).toBe('#aabbcc');
    expect(normalizeHexColor('#22C55E')).toBe('#22c55e');
    expect(normalizeHexColor('red')).toBeNull();
  });
});

describe('findTagTokens', () => {
  it('finds the #tags with their normalized name', () => {
    expect(findTagTokens('Fix #Bug in #q4-release, ok')).toEqual([
      { kind: 'tag', start: 4, end: 8, name: 'bug' },
      { kind: 'tag', start: 12, end: 23, name: 'q4-release' },
    ]);
  });

  it('ignores a # inside a word, alone or before an invalid name', () => {
    expect(findTagTokens('C# and a#b, # and #!')).toEqual([]);
  });
});

describe('findTitleTokens', () => {
  it('returns the tags and the time info in text order', () => {
    expect(findTitleTokens('#design review tomorrow 10:00', now)).toEqual([
      { kind: 'tag', start: 0, end: 7, name: 'design' },
      { kind: 'time', start: 15, end: 23 },
      { kind: 'time', start: 24, end: 29 },
    ]);
  });

  it('does not read a tag as time info', () => {
    expect(findTitleTokens('Plan #today', now)).toEqual([{ kind: 'tag', start: 5, end: 11, name: 'today' }]);
  });
});

describe('parseTodoTitle', () => {
  it('keeps a title without time info', () => {
    expect(parseTodoTitle('Write report', now)).toEqual({ title: 'Write report', startAt: null });
  });

  it('splits the title from its start time', () => {
    expect(parseTodoTitle('Demo 22/12 14:00', now)).toEqual({ title: 'Demo', startAt: local(12, 22, 14) });
    expect(parseTodoTitle('Deploy now + 2d', now)).toEqual({ title: 'Deploy', startAt: local(12, 5, 8, 15) });
  });

  it('keeps the original title when only time info is given', () => {
    expect(parseTodoTitle('Tomorrow', now)).toEqual({ title: 'Tomorrow', startAt: null });
  });

  it('keeps the tags in the title and never reads them as time info', () => {
    expect(parseTodoTitle('#design review tomorrow 10:00', now)).toEqual({ title: '#design review', startAt: local(12, 4, 10) });
    expect(parseTodoTitle('Plan #today', now)).toEqual({ title: 'Plan #today', startAt: null });
  });
});

describe('toTodoDraft', () => {
  it('keeps the typed line next to the parsed title and start time', () => {
    expect(toTodoDraft('  Demo   22/12 14:00 ', now)).toEqual({ raw: 'Demo 22/12 14:00', title: 'Demo', startAt: local(12, 22, 14) });
  });
});
