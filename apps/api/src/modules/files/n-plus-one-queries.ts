import { DIMENSIONS_COLUMN, DIMENSIONS_JSON_COLUMN } from './log-dimensions';

export const N_PLUS_ONE_STATEMENT_COLUMN = 'statement';
export const N_PLUS_ONE_ENDPOINT_COLUMN = 'endpoint';
export const N_PLUS_ONE_REPEATS_COLUMN = 'repeats';

const COLUMNS = `{
  '@timestamp': 'VARCHAR',
  'http.request.method': 'VARCHAR',
  'url.path': 'VARCHAR',
  'db.query.text': 'VARCHAR',
  'db.query.count': 'DOUBLE',
  ${DIMENSIONS_JSON_COLUMN}
}`;

/**
 * Reads an n_plus_one_log file (see docs/n_plus_one_log.md): one statement repeated in one request per row.
 * Lines without `db.query.text` or a `db.query.count` of at least 1 are ignored; whitespace in statements is collapsed.
 */
export const nPlusOneQueries = (path: string): string => `(
  SELECT
    statement AS ${N_PLUS_ONE_STATEMENT_COLUMN},
    CASE WHEN route IS NOT NULL THEN concat_ws(' ', method, route) END AS ${N_PLUS_ONE_ENDPOINT_COLUMN},
    repeats AS ${N_PLUS_ONE_REPEATS_COLUMN},
    ${DIMENSIONS_COLUMN}
  FROM (
    SELECT
      nullif(regexp_replace(trim("db.query.text"), '\\s+', ' ', 'g'), '') AS statement,
      nullif(upper(trim("http.request.method")), '') AS method,
      nullif(trim("url.path"), '') AS route,
      CAST(round("db.query.count") AS INTEGER) AS repeats,
      ${DIMENSIONS_COLUMN}
    FROM read_json('${path.replaceAll("'", "''")}', format = 'newline_delimited', columns = ${COLUMNS})
  )
  WHERE statement IS NOT NULL AND repeats >= 1
)`;
