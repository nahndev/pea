/** Ids kept from log lines as dimensions; anything else is dropped */
export const DimensionType = {
  TENANT: 'tid',
  ACCOUNT: 'aid',
} as const;

export type DimensionType = (typeof DimensionType)[keyof typeof DimensionType];

/** A uuid or a numeric id: a value that identifies nothing by itself */
export const DIMENSION_VALUE_PATTERN = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|[0-9]{1,20})$/i;

/** Values kept per dimension type and fact, most frequent first */
export const MAX_DIMENSION_VALUES = 20;

export const MAX_DIMENSION_ALIAS_LENGTH = 255;

/** Log lines a dimension value needs for its own measure */
export const MIN_BREAKDOWN_LINES = 20;
