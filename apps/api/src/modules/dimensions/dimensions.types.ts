import type { DimensionValue } from '@tomato/types';
import type { Dimension } from '../../generated/client';

/** A dimension value of a log file, before it is saved */
export interface DimensionKey {
  type: string;
  value: string;
}

/** Log lines of a fact with one dimension value, and their own measure */
export interface DimensionCount extends DimensionKey {
  count: number;
  measure?: number;
}

/** Join row of a fact and a saved dimension */
export interface DimensionLink {
  dimensionId: string;
  count: number;
  measure?: number | null;
}

export type DimensionLinkWithDimension = { count: number; measure?: number | null; dimension: Dimension };

export type { DimensionValue };
