import { DIMENSION_VALUE_PATTERN, DimensionType } from '@tomato/constants';
import type { DimensionValue } from '@tomato/types';
import { Prisma } from '../../generated/client';

const TYPES: readonly string[] = Object.values(DimensionType);

const isDimensionValue = (item: unknown): item is DimensionValue => {
  if (typeof item !== 'object' || item === null) return false;
  const { type, value, count } = item as Record<string, unknown>;
  return typeof type === 'string' && TYPES.includes(type) && typeof value === 'string' && DIMENSION_VALUE_PATTERN.test(value) && typeof count === 'number';
};

/** Stored `dimensions`, without anything else than dimension values */
export const parseDimensions = (json: Prisma.JsonValue): DimensionValue[] => (Array.isArray(json) ? (json as unknown[]).filter(isDimensionValue) : []);

export const toDimensionsJson = (dimensions: DimensionValue[] = []): Prisma.InputJsonArray =>
  dimensions.map(({ type, value, count, measure }) => (measure === undefined ? { type, value, count } : { type, value, count, measure }));

export type DimensionFilter = Pick<DimensionValue, 'type' | 'value'>;

/** `[dimension:<type>:<value>]`, a dimension value in text; the web shows its lookup display */
export const dimensionToken = ({ type, value }: DimensionFilter): string => `[dimension:${type}:${value}]`;

/** Prisma `where` of the facts having every filtered value (`dimensions @> [{ type, value }]`) */
export const dimensionsWhere = (filters: DimensionFilter[] = []): { AND?: { dimensions: { array_contains: Prisma.InputJsonArray } }[] } =>
  filters.length ? { AND: filters.map(({ type, value }) => ({ dimensions: { array_contains: [{ type, value }] } })) } : {};

/** Raw SQL version of `dimensionsWhere`, each condition starting with `AND` */
export const dimensionsSql = (column: Prisma.Sql, filters: DimensionFilter[] = []): Prisma.Sql =>
  filters.length ? Prisma.join(filters.map((filter) => Prisma.sql`AND ${column} @> ${JSON.stringify([filter])}::jsonb`), ' ') : Prisma.empty;

/** Values offered per type in a filter, most frequent first */
const MAX_DIMENSION_OPTIONS = 100;

/** Distinct dimension values of the facts of one analysis result, counts summed */
export const dimensionOptionsSql = (table: 'issues' | 'metric_results', analysisResultId: string): Prisma.Sql => Prisma.sql`
  SELECT d->>'type' AS type, d->>'value' AS value, SUM((d->>'count')::int)::int AS count
  FROM ${Prisma.raw(table)} f, jsonb_array_elements(f.dimensions) d
  WHERE f.analysis_result_id = ${analysisResultId}::uuid
  GROUP BY 1, 2
  ORDER BY 1, count DESC, value`;

/** Valid options of `dimensionOptionsSql`, at most `MAX_DIMENSION_OPTIONS` per type */
export const toDimensionOptions = (rows: unknown[]): DimensionValue[] => {
  const perType = new Map<string, number>();
  return parseDimensions(rows as Prisma.JsonValue).filter(({ type }) => {
    const seen = perType.get(type) ?? 0;
    perType.set(type, seen + 1);
    return seen < MAX_DIMENSION_OPTIONS;
  });
};
