const DATE_TIME = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
const NUMBER = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

export const formatDateTime = (iso: string) => DATE_TIME.format(new Date(iso));

export const formatNumber = (value: number) => NUMBER.format(value);

export const formatPercent = (value: number) => `${NUMBER.format(value)}%`;

export const formatDuration = (ms: number) => (ms >= 1000 ? `${NUMBER.format(ms / 1000)} s` : `${NUMBER.format(ms)} ms`);

const FILE_SIZE_UNITS = ['B', 'KB', 'MB', 'GB'] as const;

export const formatFileSize = (bytes: number) => {
  const exponent = Math.min(Math.floor(Math.log(Math.max(bytes, 1)) / Math.log(1024)), FILE_SIZE_UNITS.length - 1);
  return `${NUMBER.format(bytes / 1024 ** exponent)} ${FILE_SIZE_UNITS[exponent]}`;
};

const RELATIVE_TIME = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const RELATIVE_TIME_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1],
];

/** e.g. `1 hour ago`, in the largest unit that fits */
export const formatRelativeTime = (iso: string, now: Date = new Date()) => {
  const seconds = (new Date(iso).getTime() - now.getTime()) / 1000;
  const [unit, size] = RELATIVE_TIME_UNITS.find(([, unitSeconds]) => Math.abs(seconds) >= unitSeconds) ?? RELATIVE_TIME_UNITS.at(-1)!;
  return RELATIVE_TIME.format(Math.round(seconds / size), unit);
};
