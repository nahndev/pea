const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_MS = 86_400_000;

const pad = (value: number, length = 2) => String(Math.abs(value)).padStart(length, '0');

const isLeapYear = (year: number) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

const ordinalSuffix = (day: number) => {
  if (day >= 11 && day <= 13) return 'th';
  return ['th', 'st', 'nd', 'rd'][day % 10] ?? 'th';
};

/** ISO-8601 week and its year */
const isoWeek = (date: Date) => {
  const thursday = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() + 3 - ((date.getDay() + 6) % 7)));
  const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1);
  return { week: Math.ceil(((thursday.getTime() - yearStart) / DAY_MS + 1) / 7), year: thursday.getUTCFullYear() };
};

/** `+0700`, or `+07:00` with a separator */
const offset = (date: Date, separator = '') => {
  const minutes = -date.getTimezoneOffset();
  return `${minutes < 0 ? '-' : '+'}${pad(Math.trunc(minutes / 60))}${separator}${pad(minutes % 60)}`;
};

const isDst = (date: Date) => {
  const january = new Date(date.getFullYear(), 0, 1).getTimezoneOffset();
  const july = new Date(date.getFullYear(), 6, 1).getTimezoneOffset();
  return january !== july && date.getTimezoneOffset() === Math.min(january, july);
};

const timeZoneName = (date: Date) =>
  new Intl.DateTimeFormat('en-US', { timeZoneName: 'short' }).formatToParts(date).find(({ type }) => type === 'timeZoneName')?.value ?? offset(date, ':');

const swatch = (date: Date) => {
  const seconds = (date.getUTCHours() * 3600 + date.getUTCMinutes() * 60 + date.getUTCSeconds() + 3600) % 86_400;
  return pad(Math.floor(seconds / 86.4), 3);
};

const TOKENS: Record<string, (date: Date) => string> = {
  d: (date) => pad(date.getDate()),
  D: (date) => DAYS[date.getDay()].slice(0, 3),
  j: (date) => String(date.getDate()),
  l: (date) => DAYS[date.getDay()],
  N: (date) => String(date.getDay() || 7),
  S: (date) => ordinalSuffix(date.getDate()),
  w: (date) => String(date.getDay()),
  z: (date) => String(Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 1)) / DAY_MS)),
  W: (date) => pad(isoWeek(date).week),
  F: (date) => MONTHS[date.getMonth()],
  m: (date) => pad(date.getMonth() + 1),
  M: (date) => MONTHS[date.getMonth()].slice(0, 3),
  n: (date) => String(date.getMonth() + 1),
  t: (date) => String(new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()),
  L: (date) => (isLeapYear(date.getFullYear()) ? '1' : '0'),
  o: (date) => String(isoWeek(date).year),
  X: (date) => `${date.getFullYear() < 0 ? '-' : '+'}${pad(date.getFullYear(), 4)}`,
  x: (date) => (date.getFullYear() < 0 || date.getFullYear() > 9999 ? TOKENS.X(date) : pad(date.getFullYear(), 4)),
  Y: (date) => `${date.getFullYear() < 0 ? '-' : ''}${pad(date.getFullYear(), 4)}`,
  y: (date) => pad(date.getFullYear() % 100),
  a: (date) => (date.getHours() < 12 ? 'am' : 'pm'),
  A: (date) => (date.getHours() < 12 ? 'AM' : 'PM'),
  B: swatch,
  g: (date) => String(date.getHours() % 12 || 12),
  G: (date) => String(date.getHours()),
  h: (date) => pad(date.getHours() % 12 || 12),
  H: (date) => pad(date.getHours()),
  i: (date) => pad(date.getMinutes()),
  s: (date) => pad(date.getSeconds()),
  u: (date) => pad(date.getMilliseconds() * 1000, 6),
  v: (date) => pad(date.getMilliseconds(), 3),
  e: () => Intl.DateTimeFormat().resolvedOptions().timeZone,
  I: (date) => (isDst(date) ? '1' : '0'),
  O: (date) => offset(date),
  P: (date) => offset(date, ':'),
  p: (date) => (date.getTimezoneOffset() === 0 ? 'Z' : offset(date, ':')),
  T: timeZoneName,
  U: (date) => String(Math.floor(date.getTime() / 1000)),
};

/** Formats `date` in the server time zone like PHP `date()`; other characters are kept */
export const formatPhpDate = (date: Date, format: string) => [...format].map((char) => TOKENS[char]?.(date) ?? char).join('');
