import type { LogConverterFactory } from '../../add-ons.types';
import { MAX_QUERY_LENGTH, MONOLOG_LINE, SQL_REPLACEMENTS } from './leaneo.constants';
import type { RepeatedQuery } from './leaneo.types';
import { toRoute } from './to-route';

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined;

const asText = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() ? value.trim() : undefined);

const toTimestamp = (value: unknown): string | undefined => {
  const ms = typeof value === 'string' ? Date.parse(value) : NaN;
  return Number.isNaN(ms) ? undefined : new Date(ms).toISOString();
};

/** `datetime` and `context` of a Monolog line, written by the `LineFormatter` or the `JsonFormatter` */
const parseEntry = (line: string): { datetime?: string; context?: Record<string, unknown> } | null => {
  if (line.trimStart().startsWith('{')) {
    const entry = asRecord(JSON.parse(line));
    return { datetime: asText(entry?.datetime), context: asRecord(entry?.context) };
  }
  const match = MONOLOG_LINE.exec(line);
  if (!match?.groups) return null;
  return { datetime: match.groups.datetime, context: asRecord(JSON.parse(match.groups.context)) };
};

export const normalizeSql = (sql: string): string =>
  SQL_REPLACEMENTS.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), sql).trim().slice(0, MAX_QUERY_LENGTH);

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 1;

/** `context.repeated_queries` (one line per request) or `context.sql` and `context.count` (one line per statement, before LE-17793) */
const repeatedQueriesOf = (context: Record<string, unknown>): [string, unknown][] => {
  const repeated = asRecord(context.repeated_queries);
  return repeated ? Object.entries(repeated) : [[typeof context.sql === 'string' ? context.sql : '', context.count]];
};

/** `queries.log` line → one `n_plus_one_log` line per repeated statement (docs/n_plus_one_log.md); values in the SQL, ids in the path and the user are dropped */
export const convertQueryLine = (line: string): RepeatedQuery[] | null => {
  const entry = parseEntry(line);
  if (!entry?.context) return null;

  const path = asText(entry.context.path);
  const request = {
    '@timestamp': toTimestamp(entry.datetime),
    'http.request.method': asText(entry.context.method)?.toUpperCase(),
    'url.path': path ? toRoute(path) : undefined,
  };
  const queries = repeatedQueriesOf(entry.context).flatMap(([sql, count]): RepeatedQuery[] =>
    sql.trim() && isCount(count) ? [{ ...request, 'db.query.text': normalizeSql(sql), 'db.query.count': count }] : [],
  );
  return queries.length ? queries : null;
};

export const createQueryConverter: LogConverterFactory = () => ({ convert: convertQueryLine, flush: () => [] });
