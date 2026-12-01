import type { DimensionType } from '@tomato/constants';

export interface LookupView {
  id: string;
  type: DimensionType;
  value: string;
  display: string;
  createdAt: string;
  updatedAt: string;
}
