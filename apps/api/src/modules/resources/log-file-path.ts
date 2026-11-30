import { ResourcePlaceholder } from '@tomato/constants';
import { formatPhpDate } from '../../common/date/php-date';

export interface LogFormats {
  dateFormat: string;
  timeFormat: string;
}

/** Replaces `{date}` / `{time}` with `at` in the resource formats */
export const resolvePlaceholders = (text: string, { dateFormat, timeFormat }: LogFormats, at: Date) =>
  text.replaceAll(ResourcePlaceholder.DATE, formatPhpDate(at, dateFormat)).replaceAll(ResourcePlaceholder.TIME, formatPhpDate(at, timeFormat));
