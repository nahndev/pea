import type { DimensionType } from '@tomato/constants';

/** One id seen in the logs */
export interface DimensionView {
  id: string;
  type: DimensionType;
  value: string;
  /** Shown instead of the value */
  alias: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
}

/** A dimension value in a fact: its log lines and, for a metric result, their own measure */
export interface DimensionValue {
  id: string;
  type: DimensionType;
  value: string;
  alias: string | null;
  count: number;
  measure?: number;
}
