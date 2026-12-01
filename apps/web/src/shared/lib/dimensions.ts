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

const SHORT_ID_LENGTH = 8;

/** First characters of a uuid, enough to tell ids apart on screen; a numeric id stays whole */
export const shortDimensionValue = (value: string): string => (value.length > SHORT_ID_LENGTH + 1 ? `${value.slice(0, SHORT_ID_LENGTH)}…` : value);

/** Dimension types in `DimensionType` order, each with its values most frequent first */
export const groupDimensions = (dimensions: DimensionValue[]): [DimensionType, DimensionValue[]][] =>
  Object.values(DimensionType).flatMap((type): [DimensionType, DimensionValue[]][] => {
    const values = dimensions.filter((dimension) => dimension.type === type).sort((a, b) => b.count - a.count);
    return values.length ? [[type, values]] : [];
  });
