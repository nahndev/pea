import { LogSourcePlaceholder } from '@tomato/constants';
import { formatPhpDate } from '../../common/date/php-date';

export interface LogFormats {
  dateFormat: string;
  timeFormat: string;
}

/** Replaces `{date}` / `{time}` with `at` in the log source formats */
export const resolvePlaceholders = (text: string, { dateFormat, timeFormat }: LogFormats, at: Date) =>
  text.replaceAll(LogSourcePlaceholder.DATE, formatPhpDate(at, dateFormat)).replaceAll(LogSourcePlaceholder.TIME, formatPhpDate(at, timeFormat));
