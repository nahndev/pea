import { HEX_COLOR_PATTERN, TODO_TAG_NAME_MAX_LENGTH, TODO_TAG_NAME_PATTERN, TODO_TAG_PREFIX } from '@tomato/constants';
import type { CSSProperties } from 'react';
import { findTimeTokens, parseTimeText } from './time-parser';
import { TitleTokenKind } from './todos.constants';
import type { TodoDraft } from './todos.types';

const TAG_PATTERN = /(?<![\p{L}\p{N}])#([\p{L}\p{N}_-]+)/gu;

interface TextRange {
  start: number;
  end: number;
}

export interface TagToken extends TextRange {
  kind: typeof TitleTokenKind.TAG;
  name: string;
}

export interface TimeToken extends TextRange {
  kind: typeof TitleTokenKind.TIME;
}

export type TitleToken = TagToken | TimeToken;

/** `#Design` → `design`; `null` when it is not a tag name */
export const normalizeTodoTagName = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const name = (trimmed.startsWith(TODO_TAG_PREFIX) ? trimmed.slice(TODO_TAG_PREFIX.length) : trimmed).toLowerCase();
  return TODO_TAG_NAME_PATTERN.test(name) && name.length <= TODO_TAG_NAME_MAX_LENGTH ? name : null;
};

/** `#ABC` → `#aabbcc`; `null` when it is not a hex color */
export const normalizeHexColor = (value: unknown): string | null => {
  if (typeof value !== 'string' || !HEX_COLOR_PATTERN.test(value.trim())) return null;
  const hex = value.trim().slice(1).toLowerCase();
  return `#${hex.length === 3 ? [...hex].map((digit) => digit + digit).join('') : hex}`;
};

/** `undefined` for a tag not created yet: it keeps its neutral classes */
export const getTagStyle = (color: string | undefined): CSSProperties | undefined =>
  color ? { color: `color-mix(in oklab, ${color} 75%, var(--foreground))`, backgroundColor: `color-mix(in oklab, ${color} 18%, transparent)` } : undefined;

export const blankRanges = (text: string, ranges: TextRange[]) =>
  ranges.reduce((rest, { start, end }) => `${rest.slice(0, start)}${' '.repeat(end - start)}${rest.slice(end)}`, text);

export const findTagTokens = (text: string): TagToken[] =>
  [...text.matchAll(TAG_PATTERN)].flatMap((match) => {
    const name = normalizeTodoTagName(match[1]);
    return name ? [{ kind: TitleTokenKind.TAG, start: match.index, end: match.index + match[0].length, name }] : [];
  });

/** Tags are blanked before the time info is read, so `#today` stays a tag */
export const findTitleTokens = (text: string, now = new Date()): TitleToken[] => {
  const tags = findTagTokens(text);
  const times = findTimeTokens(blankRanges(text, tags), now).map(({ start, end }): TimeToken => ({ kind: TitleTokenKind.TIME, start, end }));
  return [...tags, ...times].sort((a, b) => a.start - b.start);
};

/** Tags stay in the title; a title made only of time info is kept as is */
export const parseTodoTitle = (input: string, now = new Date()): Omit<TodoDraft, 'raw'> => {
  const { date, tokens } = parseTimeText(blankRanges(input, findTagTokens(input)), now);
  const title = blankRanges(input, tokens).replace(/\s+/g, ' ').trim();
  return date && title ? { title, startAt: date } : { title: input.trim(), startAt: null };
};

export const toTodoDraft = (input: string, now = new Date()): TodoDraft => ({ raw: input.replace(/\s+/g, ' ').trim(), ...parseTodoTitle(input, now) });
