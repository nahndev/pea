import type { LineConverter } from '../../add-ons.types';
import { extractDimensions } from '../../extract-dimensions';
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

/** `queries.log` line → `n_plus_one_log` line (docs/n_plus_one_log.md); values in the SQL and ids in the path are dropped */
export const convertQueryLine: LineConverter = (line) => {
  const entry = parseEntry(line);
  const sql = asText(entry?.context?.sql);
  const count = entry?.context?.count;
  if (!sql || typeof count !== 'number' || !Number.isInteger(count) || count < 1) return null;

  const path = asText(entry?.context?.path);
  const query: RepeatedQuery = {
    '@timestamp': toTimestamp(entry?.datetime),
    'http.request.method': asText(entry?.context?.method)?.toUpperCase(),
    'url.path': path ? toRoute(path) : undefined,
    'db.query.text': normalizeSql(sql),
    'db.query.count': count,
    dimensions: extractDimensions(entry?.context?.batch, entry?.context),
  };
  return query;
};
