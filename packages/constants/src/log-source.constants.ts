export const LogSourceType = {
  LOCAL_FILE: 'LOCAL_FILE',
} as const;

export type LogSourceType = (typeof LogSourceType)[keyof typeof LogSourceType];

export const LogSourcePlaceholder = {
  DATE: '{date}',
  TIME: '{time}',
} as const;

export type LogSourcePlaceholder = (typeof LogSourcePlaceholder)[keyof typeof LogSourcePlaceholder];

/** Symfony Monolog `rotating_file` default */
export const DEFAULT_LOG_DATE_FORMAT = 'Y-m-d';

export const DEFAULT_LOG_TIME_FORMAT = 'H-i-s';

/** PHP date tokens and `-_.` separators, no `/` */
export const PHP_DATE_FORMAT_PATTERN = /^[dDjlNSwzWFmMntLoXxYyaABgGhHisuveIOPpTU_.-]+$/;

/** Absolute or relative path without `..` segments, only `{date}` / `{time}` as placeholders */
export const LOG_FILE_PATTERN = /^(?!(?:.*\/)?\.\.(?:\/|$))(?:[^{}]|\{date\}|\{time\})+$/;

export const MAX_LOG_FILE_PATTERN_LENGTH = 1024;

export const MAX_LOG_FORMAT_LENGTH = 50;
