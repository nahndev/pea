import type { LogConverterFactory } from '../../add-ons.types';
import { extractDimensions } from '../../extract-dimensions';
import {
  API_EXCEPTION_DELAY_MS,
  API_EXCEPTION_MESSAGE,
  CAUSE_SEPARATOR,
  DART_FRAME_SEPARATOR,
  DETAIL_PATHS,
  DETAIL_TEXT,
  HTTP_STATUS_BY_EXCEPTION,
  MAX_HELD_EXCEPTIONS,
  MAX_MESSAGE_LENGTH,
  MAX_TYPE_LENGTH,
  MESSAGE_REPLACEMENTS,
  NO_ROUTE_MESSAGE,
  PROJECT_ROOT,
  REQUEST_CHANNELS,
  SERVER_ERROR_STATUS,
  UNCAUGHT_EXCEPTION_PREFIX,
} from './leaneo.constants';
import type { BugEvent } from './leaneo.types';
import { toRoute } from './to-route';

type JsonRecord = Record<string, unknown>;

interface ParsedLine {
  event: BugEvent;
  ts?: number;
  /** Exception of a request: its path comes with the next `API exception` line */
  awaitsPath: boolean;
  isApiException: boolean;
}

const asRecord = (value: unknown): JsonRecord | undefined =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as JsonRecord) : undefined;

const asText = (value: unknown): string | undefined => (typeof value === 'string' && value.trim() ? value : undefined);

const valueAt = (record: JsonRecord | undefined, path: readonly string[]): unknown =>
  path.reduce<unknown>((value, key) => asRecord(value)?.[key], record);

const shortClass = (name: string | undefined): string | undefined => name?.split('\\').pop();

const normalize = (text: string, max: number): string | undefined =>
  MESSAGE_REPLACEMENTS.reduce((result, [pattern, replacement]) => result.replace(pattern, replacement), text)
    .trim()
    .slice(0, max) || undefined;

const toPath = (url: string): string => {
  try {
    return new URL(url).pathname;
  } catch {
    return url;
  }
};

/** Message of the exception followed by the class and message of each previous one */
const describeException = (exception: JsonRecord): string | undefined => {
  const causes: string[] = [];
  for (let cause = asRecord(exception.previous); cause; cause = asRecord(cause.previous))
    causes.push([shortClass(asText(cause.class)), asText(cause.message)].filter(Boolean).join(': '));
  return [asText(exception.message) ?? '', ...causes].join(CAUSE_SEPARATOR) || undefined;
};

const toErrorMessage = (context: JsonRecord | undefined, exception: JsonRecord | undefined): string | undefined => {
  const text = exception
    ? describeException(exception)
    : DETAIL_PATHS.map((path) => asText(valueAt(context, path))).find((detail) => detail && DETAIL_TEXT.test(detail));
  return text && normalize(text, MAX_MESSAGE_LENGTH);
};

const toStackTrace = (rawContext: unknown, exception: JsonRecord | undefined, details: JsonRecord | undefined): string | undefined => {
  const phpFrames = exception
    ? [exception.file, ...(Array.isArray(exception.trace) ? exception.trace : [])]
    : Array.isArray(rawContext)
      ? rawContext.map(asRecord).map((frame) => frame && typeof frame.file === 'string' && `${frame.file}:${String(frame.line)}`)
      : [];
  const frames = [
    ...phpFrames.filter((frame): frame is string => typeof frame === 'string').map((frame) => frame.replace(PROJECT_ROOT, '')),
    ...(asText(details?.stackTrace)?.split(DART_FRAME_SEPARATOR) ?? []),
  ]
    .map((frame) => frame.trim())
    .filter(Boolean);
  return frames.length > 0 ? frames.join('\n') : undefined;
};

const toEndpoint = (
  context: JsonRecord | undefined,
  details: JsonRecord | undefined,
  message: string | undefined,
): Pick<BugEvent, 'http.request.method' | 'url.path'> => {
  const api = asText(context?.api);
  if (api) return { 'url.path': toRoute(api) };
  const path = asText(details?.path);
  if (path) return { 'http.request.method': asText(details?.method)?.toUpperCase(), 'url.path': toRoute(toPath(path)) };
  const [, method, url] = message?.match(NO_ROUTE_MESSAGE) ?? [];
  return url ? { 'http.request.method': method, 'url.path': toRoute(toPath(url)) } : {};
};

const toStatus = (errorType: string | undefined, code: unknown, message: string | undefined): number | undefined => {
  const status = errorType && HTTP_STATUS_BY_EXCEPTION[errorType];
  if (status) return status;
  if (message?.startsWith(UNCAUGHT_EXCEPTION_PREFIX)) return SERVER_ERROR_STATUS;
  return typeof code === 'number' && code >= 400 && code <= 599 ? code : undefined;
};

const parse = (raw: string): ParsedLine | null => {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }

  const entry = asRecord(json);
  const context = asRecord(entry?.context);
  const exception = asRecord(context?.exception);
  const details = asRecord(valueAt(context, ['event', 'details']));
  const rawMessage = asText(entry?.message);
  const message = rawMessage && normalize(rawMessage, MAX_TYPE_LENGTH);
  const errorType = shortClass(asText(exception?.class) ?? asText(details?.errorType));
  if (!errorType && !message) return null;

  const ts = typeof entry?.datetime === 'string' ? Date.parse(entry.datetime) : NaN;
  const event: BugEvent = {
    '@timestamp': Number.isNaN(ts) ? undefined : new Date(ts).toISOString(),
    'log.level': asText(entry?.level_name)?.toLowerCase(),
    message,
    ...toEndpoint(context, details, rawMessage),
    'http.response.status_code': toStatus(errorType, exception?.code ?? details?.statusCode, rawMessage),
    'error.type': errorType,
    'error.message': toErrorMessage(context, exception),
    'error.stack_trace': toStackTrace(entry?.context, exception, details),
    dimensions: extractDimensions(context?.batch, context),
  };
  return {
    event,
    ts: Number.isNaN(ts) ? undefined : ts,
    awaitsPath: !!exception && REQUEST_CHANNELS.includes(String(entry?.channel)) && !event['url.path'],
    isApiException: rawMessage === API_EXCEPTION_MESSAGE && !!event['url.path'],
  };
};

const isTooOld = (held: ParsedLine, now: number | undefined): boolean =>
  now === undefined || held.ts === undefined || now - held.ts > API_EXCEPTION_DELAY_MS;

/**
 * Monolog `exceptions.log` → `bug_log` (docs/bug_log.md).
 * The `API exception` line of a request gives its path to the exception logged just before it and is not written.
 */
export const createExceptionConverter: LogConverterFactory = () => {
  const held: ParsedLine[] = [];

  const release = (now: number | undefined): BugEvent[] => {
    const released: BugEvent[] = [];
    while (held.length > 0 && (held.length > MAX_HELD_EXCEPTIONS || isTooOld(held[0], now))) released.push(held.shift()!.event);
    return released;
  };

  return {
    convert: (line) => {
      const parsed = parse(line);
      if (!parsed) return null;
      const released = release(parsed.ts);
      if (parsed.awaitsPath) {
        held.push(parsed);
        return released;
      }
      const request = parsed.isApiException ? held.shift() : undefined;
      const event = request ? { ...request.event, 'url.path': parsed.event['url.path'] } : parsed.event;
      return [...released, event];
    },
    flush: () => held.splice(0).map(({ event }) => event),
  };
};
