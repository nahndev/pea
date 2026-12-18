export const MAX_TYPE_LENGTH = 255;
export const MAX_MESSAGE_LENGTH = 500;

/** Server path before the project folders, dropped from stack frames */
export const PROJECT_ROOT = /^.*?\/(?=(?:src|vendor|public|bin|config)\/)/;

export const UNCAUGHT_EXCEPTION_PREFIX = 'Uncaught PHP Exception';
/** Channels of exceptions raised while handling an HTTP request */
export const REQUEST_CHANNELS: readonly string[] = ['request', 'app'];
/** Logged by Leaneo after the exception of a request, with the path of the request in `context.api` */
export const API_EXCEPTION_MESSAGE = 'API exception';
/** Longest delay between an exception and the `API exception` line of its request */
export const API_EXCEPTION_DELAY_MS = 1000;
/** Exceptions held at most while waiting for their `API exception` line */
export const MAX_HELD_EXCEPTIONS = 100;

/** Where the cause is, in `context`, of a log without exception; the first text found wins */
export const DETAIL_PATHS: readonly (readonly string[])[] = [
  ['error'],
  ['message'],
  ['report', 'failure', 'message'],
  ['event', 'details', 'message'],
];
/** A detail made only of numbers (a duration…) says nothing once normalised */
export const DETAIL_TEXT = /\p{L}/u;
export const CAUSE_SEPARATOR = ' ← caused by ';

/** Frame separators of a Dart stack trace (`#0      main (package:app/main.dart:12)`), async gaps included */
export const DART_FRAME_SEPARATOR = /\n|#\d+\s+|<asynchronous suspension>/;
export const SERVER_ERROR_STATUS = 500;

export const HTTP_STATUS_BY_EXCEPTION: Readonly<Record<string, number>> = {
  BadRequestHttpException: 400,
  UnauthorizedHttpException: 401,
  AccessDeniedHttpException: 403,
  NotFoundHttpException: 404,
  MethodNotAllowedHttpException: 405,
  ConflictHttpException: 409,
  GoneHttpException: 410,
  UnprocessableEntityHttpException: 422,
  TooManyRequestsHttpException: 429,
  ServiceUnavailableHttpException: 503,
};

export const NO_ROUTE_MESSAGE = /No route found for "([A-Z]+) ([^"\s]+)"/;

/** Personal data and ids replaced in messages, in order */
export const MESSAGE_REPLACEMENTS: readonly [RegExp, string][] = [
  [/\[[^\]]*\]/g, ' '],
  [/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '{email}'],
  [/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '{id}'],
  [/\b\d{1,3}(\.\d{1,3}){3}\b/g, '{ip}'],
  [/\+?\d[\d .-]{6,}\d/g, '{n}'],
  [/\d+\.\d+|\d{3,}/g, '{n}'],
  [/\b[0-9a-f]{16,}\b/gi, '{id}'],
  [/\s+/g, ' '],
];

export const ID_SEGMENT = /^(-?\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
export const ID_PLACEHOLDER = '{id}';

export const MS_PER_SECOND = 1000;

/** Message of the `api_performance` channel, with `context.status` and `context.response_bytes` */
export const API_PERFORMANCE_MESSAGE = 'API performance log';

/** Monolog `LineFormatter` line: `[datetime] channel.LEVEL: message {context} [extra]` */
export const MONOLOG_LINE = /^\[(?<datetime>[^\]]+)\]\s+[\w.-]+\.[A-Z]+:\s.*?\s(?<context>\{.*\})\s+(?:\[.*\]|\{.*\})\s*$/;

/** Literal values and variable `IN` lists of a statement replaced by `?`, in order, so one query keeps one text and no value is copied */
export const SQL_REPLACEMENTS: readonly [RegExp, string][] = [
  [/'(?:[^']|'')*'/g, '?'],
  [/(?<![\w$."])-?\d+(?:\.\d+)?(?![\w"])/g, '?'],
  [/\bIN\s*\(\s*\?(?:\s*,\s*\?)*\s*\)/gi, 'IN (?)'],
  [/\s+/g, ' '],
];
export const MAX_QUERY_LENGTH = 4000;
