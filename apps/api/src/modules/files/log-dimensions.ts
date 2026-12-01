import { DIMENSION_VALUE_PATTERN, DimensionType, MAX_DIMENSION_VALUES, MIN_BREAKDOWN_LINES } from '@tomato/constants';
import type { DimensionCount } from '../dimensions/dimensions.types';
import { queryRows } from './duckdb-query';

export const DIMENSIONS_COLUMN = 'dimensions';

/** `read_json` column of the `dimensions` object; any other shape reads as no dimension */
export const DIMENSIONS_JSON_COLUMN = `${DIMENSIONS_COLUMN}: 'JSON'`;

const WHOLE_FILE = '';

export interface DimensionQuery {
  /** DuckDB relation with a `dimensions` column */
  source: string;
  /** Expression the facts group lines by; none for one fact over the whole file */
  groupBy?: string;
  /** Lines counted in a fact */
  where?: string;
  /** Aggregate of the fact, measured again over the lines of each value that has enough of them */
  measure?: string;
}

/** Dimension values of each fact, keyed by its group as text; only known types with an opaque id are kept */
export const dimensionValues = async ({ source, groupBy, where = 'true', measure }: DimensionQuery): Promise<Map<string, DimensionCount[]>> => {
  const lines = Object.values(DimensionType)
    .map(
      (type) => `SELECT *, ${groupBy ?? `'${WHOLE_FILE}'`} AS dimension_group, '${type}' AS dimension_type,
        json_extract_string(${DIMENSIONS_COLUMN}, '$.${type}') AS dimension_value
      FROM ${source} WHERE ${where}`,
    )
    .join(' UNION ALL ');
  const rows = await queryRows(`
    SELECT dimension_group, dimension_type, dimension_value, count(*) AS count,
      ${measure ? `CASE WHEN count(*) >= ${MIN_BREAKDOWN_LINES} THEN ${measure} END` : 'NULL'} AS measure
    FROM (${lines})
    WHERE dimension_group IS NOT NULL AND regexp_full_match(dimension_value, '${DIMENSION_VALUE_PATTERN.source}', 'i')
    GROUP BY dimension_group, dimension_type, dimension_value
    QUALIFY row_number() OVER (PARTITION BY dimension_group, dimension_type ORDER BY count(*) DESC, dimension_value) <= ${MAX_DIMENSION_VALUES}
    ORDER BY dimension_group, dimension_type, count DESC, dimension_value
  `);

  const byGroup = new Map<string, DimensionCount[]>();
  for (const row of rows) {
    const group = String(row.dimension_group);
    const value: DimensionCount = { type: String(row.dimension_type), value: String(row.dimension_value), count: Number(row.count) };
    if (row.measure !== null && row.measure !== undefined) value.measure = Number(row.measure);
    byGroup.set(group, [...(byGroup.get(group) ?? []), value]);
  }
  return byGroup;
};

/** Dimension values of the one fact over the whole file */
export const wholeFileDimensions = async (query: Omit<DimensionQuery, 'groupBy'>): Promise<DimensionCount[]> =>
  (await dimensionValues(query)).get(WHOLE_FILE) ?? [];
