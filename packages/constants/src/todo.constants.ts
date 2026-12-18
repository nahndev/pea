export const TODO_TITLE_MAX_LENGTH = 500;

export const TODO_TAG_NAME_MAX_LENGTH = 50;

export const TODO_TAG_PREFIX = '#';

/** A tag name without `#`: letters, digits, `_` or `-` */
export const TODO_TAG_NAME_PATTERN = /^[\p{L}\p{N}_-]+$/u;

export const DEFAULT_TODO_TAG_COLOR = '#64748b';

/** `#rgb` or `#rrggbb` */
export const HEX_COLOR_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
