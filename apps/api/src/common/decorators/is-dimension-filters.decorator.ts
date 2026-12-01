import { applyDecorators } from '@nestjs/common';
import { DIMENSION_VALUE_PATTERN, DimensionType } from '@tomato/constants';
import { Transform } from 'class-transformer';
import { IsOptional, ValidateBy } from 'class-validator';
import type { DimensionFilter } from '../dimensions/dimensions';

const TYPES: readonly string[] = Object.values(DimensionType);

/** `<type>:<value>` → filter, or the text itself when malformed */
const toFilter = (text: unknown): DimensionFilter | unknown => {
  if (typeof text !== 'string') return text;
  const separator = text.indexOf(':');
  return separator > 0 ? { type: text.slice(0, separator), value: text.slice(separator + 1) } : text;
};

const isFilter = (item: unknown): boolean => {
  if (typeof item !== 'object' || item === null) return false;
  const { type, value } = item as Record<string, unknown>;
  return typeof type === 'string' && TYPES.includes(type) && typeof value === 'string' && DIMENSION_VALUE_PATTERN.test(value);
};

/** Repeatable `dimension=<type>:<value>` query, e.g. `dimension=tid:33c1…`; a fact must have every value */
export function IsDimensionFilters() {
  return applyDecorators(
    IsOptional(),
    Transform(({ value }: { value: unknown }) => (Array.isArray(value) ? value : [value]).map(toFilter)),
    ValidateBy({ name: 'isDimensionFilters', validator: { validate: (value: unknown) => Array.isArray(value) && value.every(isFilter) } }),
  );
}
