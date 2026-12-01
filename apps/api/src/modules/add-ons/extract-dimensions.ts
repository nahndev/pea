import { DIMENSION_VALUE_PATTERN, DimensionType } from '@tomato/constants';

/** `dimensions` of a converted line: only known types with an opaque id */
export type LineDimensions = Partial<Record<DimensionType, string>>;

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined;

const asId = (value: unknown): string | undefined => {
  const id = typeof value === 'number' && Number.isSafeInteger(value) ? String(value) : typeof value === 'string' ? value.trim() : undefined;
  return id && DIMENSION_VALUE_PATTERN.test(id) ? id : undefined;
};

/** Ids of the dimension types found in `sources` (first one wins); anything else, e.g. emails or IPs, is dropped */
export const extractDimensions = (...sources: unknown[]): LineDimensions | undefined => {
  const dimensions: LineDimensions = {};
  for (const type of Object.values(DimensionType)) {
    const id = sources.map((source) => asId(asRecord(source)?.[type])).find(Boolean);
    if (id) dimensions[type] = id;
  }
  return Object.keys(dimensions).length ? dimensions : undefined;
};
