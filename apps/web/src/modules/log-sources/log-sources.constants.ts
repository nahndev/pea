import { LogSourceType } from '@tomato/constants';

export const LOG_SOURCE_FIELD_ERRORS: Record<string, string> = {
  required: 'This field is required.',
  too_long: 'Must be at most 255 characters.',
  too_long_path: 'Must be at most 1024 characters.',
  invalid_path: 'Use a path without .. segments; only {date} and {time} are allowed as placeholders.',
  invalid_format: 'Use PHP date characters (e.g. Y-m-d) with - _ . as separators.',
  invalid: 'This value is not valid.',
};

export const LOG_SOURCE_TYPE_LABEL: Record<LogSourceType, string> = {
  [LogSourceType.LOCAL_FILE]: 'Local file',
};
