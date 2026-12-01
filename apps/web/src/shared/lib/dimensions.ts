import { DimensionType } from '@tomato/constants';
import type { DimensionValue, DimensionView } from '@tomato/types';
import { z } from 'zod';

/** Alias of a dimension value, else `<type>:<value>` */
export const dimensionText = ({ type, value, alias }: Pick<DimensionView, 'type' | 'value' | 'alias'>): string => alias ?? `${type}:${value}`;

/** Repeatable `dimension` search param of dimension ids; invalid values are dropped */
export const dimensionParam = z
  .preprocess((value) => (value === undefined ? [] : Array.isArray(value) ? value : [value]), z.array(z.string()))
  .transform((ids) => [...new Set(ids.filter((id) => z.uuid().safeParse(id).success))])
  .catch([]);

/** Dimension values written as text, most frequent first, for copies and exports */
export const dimensionsText = (dimensions: DimensionValue[]): string =>
  dimensions.map((dimension) => `${dimensionText(dimension)}×${dimension.count}`).join(', ');

const SHORT_ID_LENGTH = 8;

/** First characters of a uuid, enough to tell ids apart on screen; a numeric id stays whole */
export const shortDimensionValue = (value: string): string => (value.length > SHORT_ID_LENGTH + 1 ? `${value.slice(0, SHORT_ID_LENGTH)}…` : value);

/** Dimension types in `DimensionType` order, each with its values most frequent first */
export const groupDimensions = (dimensions: DimensionValue[]): [DimensionType, DimensionValue[]][] =>
  Object.values(DimensionType).flatMap((type): [DimensionType, DimensionValue[]][] => {
    const values = dimensions.filter((dimension) => dimension.type === type).sort((a, b) => b.count - a.count);
    return values.length ? [[type, values]] : [];
  });
