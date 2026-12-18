import { addDays, describeTimeAgo, formatDay, formatDayTime, nextTimeAgoTick, startOfDay } from '../todo-dates';
import { useNow } from './use-now';

type DateInput = Date | string | null | undefined;

const toDate = (value: DateInput) => (value ? new Date(value) : null);

const useToday = (date: Date | null) => useNow((now) => (date ? addDays(startOfDay(now), 1).getTime() : null));

/** `Today`, `Yesterday`, `22/12`; refreshed at midnight */
export function useRelativeDay(value: DateInput) {
  const date = toDate(value);
  const now = useToday(date);
  return date && formatDay(date, now);
}

/** `Today 09:30`, `22/12 10:00`; refreshed at midnight */
export function useRelativeDayTime(value: DateInput) {
  const date = toDate(value);
  const now = useToday(date);
  return date && formatDayTime(date, now);
}

/** `5 minutes ago`; refreshed when it changes */
export function useTimeAgo(value: DateInput) {
  const date = toDate(value);
  const now = useNow((current) => (date ? nextTimeAgoTick(date, current) : null));
  return date && describeTimeAgo(date, now);
}
