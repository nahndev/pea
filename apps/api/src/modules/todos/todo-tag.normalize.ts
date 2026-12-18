import { HEX_COLOR_PATTERN, TODO_TAG_NAME_MAX_LENGTH, TODO_TAG_NAME_PATTERN, TODO_TAG_PREFIX } from '@tomato/constants';

/** `#Design` → `design`; `null` when it is not a tag name */
export const normalizeTodoTagName = (value: unknown): string | null => {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  const name = (trimmed.startsWith(TODO_TAG_PREFIX) ? trimmed.slice(TODO_TAG_PREFIX.length) : trimmed).toLowerCase();
  return TODO_TAG_NAME_PATTERN.test(name) && name.length <= TODO_TAG_NAME_MAX_LENGTH ? name : null;
};

/** `#ABC` → `#aabbcc`; `null` when it is not a hex color */
export const normalizeHexColor = (value: unknown): string | null => {
  if (typeof value !== 'string' || !HEX_COLOR_PATTERN.test(value.trim())) return null;
  const hex = value.trim().slice(1).toLowerCase();
  return `#${hex.length === 3 ? [...hex].map((digit) => digit + digit).join('') : hex}`;
};
