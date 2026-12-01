import { DIMENSION_VALUE_PATTERN, DimensionType } from '@tomato/constants';
import type { DimensionValue } from '@tomato/types';
import { z } from 'zod';

type DimensionKey = Pick<DimensionValue, 'type' | 'value'>;

const TYPES: readonly string[] = Object.values(DimensionType);

/** `[dimension:<type>:<value>]`, a dimension value in text; `LookupText` shows its display */
export const dimensionToken = ({ type, value }: DimensionKey): string => `[dimension:${type}:${value}]`;

/** `<type>:<value>`, a dimension value in a `dimension` query */
export const dimensionFilter = ({ type, value }: DimensionKey): string => `${type}:${value}`;

const isDimensionFilter = (text: string): boolean => {
  const separator = text.indexOf(':');
  return separator > 0 && TYPES.includes(text.slice(0, separator)) && DIMENSION_VALUE_PATTERN.test(text.slice(separator + 1));
};

/** Repeatable `dimension` search param; invalid values are dropped */
export const dimensionParam = z
  .preprocess((value) => (value === undefined ? [] : Array.isArray(value) ? value : [value]), z.array(z.string()))
  .transform((filters) => [...new Set(filters.filter(isDimensionFilter))])
  .catch([]);

/** Dimension values written as text, most frequent first, for copies and exports */
export const dimensionsText = (dimensions: DimensionValue[]): string =>
  dimensions.map((dimension) => `${dimensionToken(dimension)}×${dimension.count}`).join(', ');
