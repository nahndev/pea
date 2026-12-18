import type { LineConverter } from '../../add-ons.types';
import { API_PERFORMANCE_MESSAGE, MS_PER_SECOND } from './leaneo.constants';
import type { SlowApiRecord } from './leaneo.types';
import { toRoute } from './to-route';

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined;

const asNumber = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

const parseSlowApi = (context: Record<string, unknown> | undefined, datetimeSeconds: number): SlowApiRecord | null => {
  const request = asRecord(context?.request);
  const durationMs = asNumber(context?.elapsedMilleSecond);
  if (typeof request?.url !== 'string' || typeof request.method !== 'string') return null;
  if (durationMs === undefined || durationMs < 0) return null;

  const endSeconds = asNumber(context?.responseTime) ?? (Number.isNaN(datetimeSeconds) ? undefined : datetimeSeconds);
  if (endSeconds === undefined) return null;

  return { url: request.url, method: request.method, durationMs, endSeconds };
};

/** `API performance log` line of the `api_performance` channel (LE-17793) */
const parseApiPerformance = (context: Record<string, unknown> | undefined, datetimeSeconds: number): SlowApiRecord | null => {
  const durationMs = asNumber(context?.duration);
  if (typeof context?.path !== 'string' || typeof context.method !== 'string') return null;
  if (durationMs === undefined || durationMs < 0 || Number.isNaN(datetimeSeconds)) return null;

  const statusCode = asNumber(context.status);
  const responseBytes = asNumber(context.response_bytes);
  return {
    url: context.path,
    method: context.method,
    durationMs,
    endSeconds: datetimeSeconds,
    statusCode: statusCode !== undefined && Number.isInteger(statusCode) ? statusCode : undefined,
    responseBytes: responseBytes !== undefined && Number.isInteger(responseBytes) && responseBytes >= 0 ? responseBytes : undefined,
  };
};

const parse = (raw: string): SlowApiRecord | null => {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }

  const entry = asRecord(json);
  const context = asRecord(entry?.context);
  const datetimeSeconds = typeof entry?.datetime === 'string' ? Date.parse(entry.datetime) / MS_PER_SECOND : NaN;
  return entry?.message === API_PERFORMANCE_MESSAGE ? parseApiPerformance(context, datetimeSeconds) : parseSlowApi(context, datetimeSeconds);
};

/** `slow_api.log` or `API performance log` line → `api_metric` line (docs/api_metric.md) */
export const convertSlowApiLine: LineConverter = (line) => {
  const record = parse(line);
  if (!record) return null;
  return {
    ts: Math.round(record.endSeconds * MS_PER_SECOND),
    method: record.method.toUpperCase(),
    route: toRoute(record.url),
    status: record.statusCode,
    ms: record.durationMs,
    bytes: record.responseBytes,
  };
};
