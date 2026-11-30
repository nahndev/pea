import { ResourceType } from '@tomato/constants';

export const RESOURCE_FIELD_ERRORS: Record<string, string> = {
  required: 'This field is required.',
  too_long: 'Must be at most 255 characters.',
  too_long_path: 'Must be at most 1024 characters.',
  invalid_path: 'Use a path without .. segments; only {date} and {time} are allowed as placeholders.',
  invalid_format: 'Use PHP date characters (e.g. Y-m-d) with - _ . as separators.',
  invalid: 'This value is not valid.',
};

export const RESOURCE_TYPE_LABEL: Record<ResourceType, string> = {
  [ResourceType.LOCAL_FILE]: 'Local file',
};
