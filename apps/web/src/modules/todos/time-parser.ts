import {
  CONNECTORS,
  DAY_OFFSET,
  Meridiem,
  OFFSET_UNIT_WORDS,
  OffsetUnit,
  TimeWord,
  WEEKDAY_INDEX,
  Weekday,
} from './time-parser.constants';

export interface TimeToken {
  start: number;
  end: number;
}

export interface ParsedTimeText {
  text: string;
  date: Date | null;
  tokens: TimeToken[];
}

const OFFSET_UNIT_BY_WORD = Object.fromEntries(
  Object.values(OffsetUnit).flatMap((unit) => OFFSET_UNIT_WORDS[unit].map((word) => [word, unit] as const)),
);

const START = '(?<![\\p{L}\\p{N}/:])';
const END = '(?![\\p{L}\\p{N}/:])';
const CONNECTOR = `(?:(?:${CONNECTORS.join('|')})\\s+)?`;
const MERIDIEM = Object.values(Meridiem).join('|');
const OFFSET = `(?:\\s*([+-])\\s*(\\d{1,4})\\s*(${Object.keys(OFFSET_UNIT_BY_WORD).join('|')}))?`;

const DATE_PATTERN = new RegExp(`${START}${CONNECTOR}(\\d{1,2})[/-](\\d{1,2})(?:[/-](\\d{4}|\\d{2}))?${END}`, 'iu');
const TIME_PATTERN = new RegExp(
  `${START}${CONNECTOR}(\\d{1,2})(?=:|\\s*(?:${MERIDIEM}))(?::(\\d{2}))?(?:\\s*(${MERIDIEM}))?${OFFSET}${END}`,
  'iu',
);
const WORDS = [...Object.values(TimeWord), ...Object.values(Weekday)];
const WORD_PATTERN = new RegExp(`${START}${CONNECTOR}(${WORDS.join('|')})${OFFSET}${END}`, 'iu');

function parseDate(match: RegExpExecArray, now: Date) {
  const day = Number(match[1]);
  const month = Number(match[2]) - 1;
  const year = match[3] ? Number(match[3].padStart(4, '20')) : now.getFullYear();
  const date = new Date(year, month, day);
  const isValid = date.getFullYear() === year && date.getMonth() === month && date.getDate() === day;
  return isValid ? date : null;
}

function parseOffset(sign: string | undefined, amount: string, unit: string) {
  if (!sign) return null;
  return { amount: Number(amount) * (sign === '-' ? -1 : 1), unit: OFFSET_UNIT_BY_WORD[unit.toLowerCase()] };
}

function parseTime(match: RegExpExecArray) {
  let hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  const meridiem = match[3]?.toLowerCase();

  if (meridiem && (hours < 1 || hours > 12)) return null;
  if (meridiem === Meridiem.PM && hours < 12) hours += 12;
  if (meridiem === Meridiem.AM && hours === 12) hours = 0;

  if (hours >= 24 || minutes >= 60) return null;
  return { hours, minutes, offset: parseOffset(match[4], match[5], match[6]) };
}

function parseWord(match: RegExpExecArray) {
  const word = match[1].toLowerCase() as TimeWord | Weekday;
  return { word, offset: parseOffset(match[2], match[3], match[4]) };
}

function getDayOffset(word: TimeWord | Weekday, now: Date) {
  if (word in DAY_OFFSET) return DAY_OFFSET[word as TimeWord];
  return (WEEKDAY_INDEX[word as Weekday] - now.getDay() + 7) % 7;
}

function scanTimeText(input: string, now: Date) {
  let rest = input;
  const tokens: TimeToken[] = [];

  const take = <T>(pattern: RegExp, read: (match: RegExpExecArray) => T | null) => {
    const match = pattern.exec(rest);
    const value = match && read(match);
    if (!match || value === null) return null;

    const end = match.index + match[0].length;
    tokens.push({ start: match.index, end });
    rest = `${rest.slice(0, match.index)}${' '.repeat(match[0].length)}${rest.slice(end)}`;
    return value;
  };

  const word = take(WORD_PATTERN, parseWord);
  const date = take(DATE_PATTERN, (match) => parseDate(match, now));
  const time = take(TIME_PATTERN, parseTime);

  return { date, time, word, rest, tokens: tokens.sort((a, b) => a.start - b.start) };
}

export function findTimeTokens(input: string, now = new Date()): TimeToken[] {
  return scanTimeText(input, now).tokens;
}

export function parseTimeText(input: string, now = new Date()): ParsedTimeText {
  const { date, time, word, rest, tokens } = scanTimeText(input, now);
  const text = rest.replace(/\s+/g, ' ').trim();
  if (tokens.length === 0) return { text, date: null, tokens };

  const result = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (date) {
    result.setFullYear(date.getFullYear(), date.getMonth(), date.getDate());
  } else if (word) {
    result.setDate(result.getDate() + getDayOffset(word.word, now));
  }

  const { hours, minutes } = time ?? { hours: now.getHours(), minutes: now.getMinutes() };
  result.setHours(hours, minutes);

  for (const offset of [word?.offset, time?.offset]) {
    if (offset?.unit === OffsetUnit.MINUTE) result.setMinutes(result.getMinutes() + offset.amount);
    if (offset?.unit === OffsetUnit.HOUR) result.setHours(result.getHours() + offset.amount);
    if (offset?.unit === OffsetUnit.DAY) result.setDate(result.getDate() + offset.amount);
    if (offset?.unit === OffsetUnit.WEEK) result.setDate(result.getDate() + offset.amount * 7);
  }

  return { text, date: result, tokens };
}
