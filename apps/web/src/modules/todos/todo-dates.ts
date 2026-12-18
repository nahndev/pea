import type { TodoRange } from './todos.types';

const MS_PER_DAY = 86_400_000;
const RELATIVE_DAYS: Record<number, string> = { [-1]: 'Yesterday', 0: 'Today', 1: 'Tomorrow' };
const TIME_AGO_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * 60],
  ['month', 30 * 24 * 60 * 60],
  ['week', 7 * 24 * 60 * 60],
  ['day', 24 * 60 * 60],
  ['hour', 60 * 60],
  ['minute', 60],
];
const TIME_AGO = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

export const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

export const toRange = (from: Date, to: Date): TodoRange => ({ from: from.toISOString(), to: to.toISOString() });

/** The soonest of `times` after `now`, at most the next midnight */
export const findNextTick = (times: Date[], now: Date) => {
  const nextMidnight = addDays(startOfDay(now), 1).getTime();
  const upcoming = times.map((time) => time.getTime()).filter((time) => time > now.getTime());
  return new Date(Math.min(nextMidnight, ...upcoming));
};

export const formatTime = (date: Date) => date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/** `Today`, `Tomorrow`, `Yesterday`, else `dd/mm` (`dd/mm/yyyy` in another year) */
export const formatDay = (date: Date, now: Date) => {
  const dayDiff = Math.round((startOfDay(date).getTime() - startOfDay(now).getTime()) / MS_PER_DAY);
  return (
    RELATIVE_DAYS[dayDiff] ??
    date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: date.getFullYear() === now.getFullYear() ? undefined : 'numeric' })
  );
};

/** `Today 09:30`, `22/12 10:00` */
export const formatDayTime = (date: Date, now: Date) => `${formatDay(date, now)} ${formatTime(date)}`;

/** `just now`, `5 minutes ago`, `yesterday`, `in 2 hours` */
export const describeTimeAgo = (date: Date, now: Date): string => {
  const seconds = Math.round((date.getTime() - now.getTime()) / 1000);
  for (const [unit, size] of TIME_AGO_UNITS) {
    if (Math.abs(seconds) >= size) return TIME_AGO.format(Math.trunc(seconds / size), unit);
  }
  return 'just now';
};

/** When the count of the current unit changes */
export const nextTimeAgoTick = (date: Date, now: Date) => {
  const distance = Math.abs(now.getTime() - date.getTime());
  const unitSize = (TIME_AGO_UNITS.find(([, size]) => distance >= size * 1000)?.[1] ?? 60) * 1000;
  const count = Math.floor(distance / unitSize);
  return date.getTime() <= now.getTime() ? date.getTime() + (count + 1) * unitSize : Math.max(now.getTime() + 1, date.getTime() - count * unitSize);
};
