# Add-ons

Add-ons let an analysis be created from a log in another tool's format. They work like editor extensions: each
add-on is a folder that declares what it contributes in a manifest, and the API discovers the folders at startup.

```
apps/api/src/modules/add-ons/plugins/<id>/
  index.ts             default export: AddOnPlugin = { manifest, converters }
  <id>.manifest.ts     AddOnManifest (@tomato/types): id, version, label, description, converters[]
  *.converter.ts       one converter per manifest converter (LineConverter or LogConverterFactory)
```

- `AddOnRegistry` loads every `plugins/*/index` and checks each manifest: unique id, at most one converter per schema,
  an implementation for every declared converter. A broken add-on stops the API at startup.
- `GET /rest/add-ons` returns the manifests. The new analysis form shows one switch per add-on that converts the
  selected schema, with the converter `input` and `hint`; nothing in the web app names an add-on.
- `POST /rest/analyses` takes `addOn` (an add-on id) next to the log file. Unknown id or schema not converted:
  `ADD_ON_NOT_FOUND`. No line converted: `LOG_FILE_INVALID`.

## Converter contract

```ts
interface LogConverter {
  convert(line: string): object[] | null; // records to write, `null` (or a thrown error) to skip the line
  flush(): object[];                      // records still held at the end
}
type LogConverterFactory = () => LogConverter;
```

The host (`convert-lines.ts`) creates one converter per upload, reads the upload line by line, skips blank lines,
writes each record as one NDJSON line, then writes what `flush` returns. `converted` counts written records and
`skipped` counts skipped lines. A converter may return `[]` to hold a line back and merge it with a later one.
`perLine(fn)` wraps a one-line-one-record `LineConverter` that keeps no state. Uploads are written to a temporary folder by multer and streamed from disk to
storage, so a 50 MB log is never held in memory; the temporary files are removed when the request ends.

## Leaneo

| Converter    | Schemas        | Upload           | Output                       |
| ------------ | -------------- | ---------------- | ---------------------------- |
| `slow-api`   | `API`, `QUERY` | `slow_api.log`   | [api_metric](api_metric.md) |
| `exceptions` | `BUG`          | `exceptions.log` | [bug_log](bug_log.md)       |
| `frontend-performance` | `FRONTEND` | `frontend_performance.log` | [frontend_metric](frontend_metric.md) |
| `queries`    | `N_PLUS_ONE`   | `queries.log`    | [n_plus_one_log](n_plus_one_log.md) |


The `frontend-performance` converter writes `identities` with the `tid` and `aid` of `context.batch`, only when they
are opaque ids (`extractIdentities`, see [identities.md](identities.md)); emails, IPs and other keys are dropped.

### `slow-api`

Converts a `slow_api.log` file, or a log of the `api_performance` channel (`API performance log`, since LE-17793),
to the NDJSON format of the `api_metric` log ([api_metric.md](api_metric.md)), for the `API` and `QUERY` schemas.

#### Input

One JSON record per line, `slow_api.log`:

```json
{"message": "API response time", "context": {"request": {"url": "/api/activite_equipement/gets", "method": "GET"}, "IPs": ["172.71.232.3"], "user": "someone@example.com", "requestTime: ": 1793216768.344719, "responseTime": 1793216775.601549, "elapsedMilleSecond": 7257}, "level": 500, "level_name": "CRITICAL", "datetime": "2026-10-28T19:46:15.601578+00:00"}
```

or `API performance log`:

```json
{"message": "API performance log", "context": {"method": "GET", "route": "api_export_get", "path": "/api/export/12345", "status": 200, "duration": 812.5, "memory_peak_bytes": 62914560, "request_bytes": null, "response_bytes": 734003, "response_gzip": false, "user_uuid": "0b7c…", "session_hash": "3f9a1c2b4d5e6f70", "IPs": ["172.69.222.4"], "spans": []}, "level_name": "INFO", "channel": "api_performance", "datetime": "2026-12-18T09:12:03.418204+00:00"}
```

#### Mapping

One line in, one `api_metric` line out. `API performance log` lines:

| api_metric | Source                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------- |
| `ms`       | `context.duration`                                                                          |
| `method`   | `context.method`, upper-cased                                                               |
| `route`    | `context.path`, numeric and UUID segments replaced by `{id}`                                |
| `status`   | `context.status`                                                                            |
| `bytes`    | `context.response_bytes`, used by the response size rules                                   |
| `ts`       | `datetime` in epoch milliseconds                                                            |

`slow_api.log` lines:

| api_metric | Source                                                                                      |
| ---------- | ------------------------------------------------------------------------------------------- |
| `ms`       | `context.elapsedMilleSecond`                                                                |
| `method`   | `context.request.method`, upper-cased                                                       |
| `route`    | `context.request.url` without query string, numeric and UUID segments replaced by `{id}`    |
| `ts`       | `context.responseTime` in epoch milliseconds, else `datetime`                               |

Not carried over: `user`, `user_uuid`, `session_hash`, `IPs`, the request time and the free-form fields, so no personal data ends up in the analysis file.
For `slow_api.log`, `status` and `bytes` are not written because the slow log has neither (`level` is the log severity); the status-based rules
(`ERROR_RATE`, `CLIENT_ERROR_RATE`, `ROUTE_ERROR_RATE`) and the response size rules never match on it.

Lines that are blank, not valid JSON, or missing the url (path), method, duration or a time are skipped and counted.
A `status` or `response_bytes` that is not an integer is left out.

#### Example

`GET /api/process/generate-pdf-wopi/87472/1/1/1018?timeZone=-60` taking 5378 ms becomes route
`/api/process/generate-pdf-wopi/{id}/{id}/{id}/{id}` and `ms` 5378.

### `exceptions`

Converts a Monolog `exceptions.log` file to the NDJSON format of the bug log ([bug_log.md](bug_log.md)),
for the `BUG` schema.

#### Mapping

One line in, one `bug_log` line out, except the `API exception` line of a request (see below).

| bug_log                     | Source                                                                                         |
| --------------------------- | ---------------------------------------------------------------------------------------------- |
| `@timestamp`                | `datetime`, ISO 8601 in UTC (milliseconds)                                                     |
| `log.level`                 | `level_name`, lower-cased                                                                      |
| `message`                   | `message`, normalised, 255 characters                                                          |
| `error.type`                | short class of `context.exception.class`, else `context.event.details.errorType` (mobile)      |
| `error.message`             | `context.exception.message` then `← caused by <class>: <message>` for each `previous` exception; without exception the first text of `context.error`, `context.message`, `context.report.failure.message`, `context.event.details.message`. Normalised, 500 characters |
| `error.stack_trace`         | `context.exception.file` then `trace`, or `file:line` of a `context` logged as a backtrace, server path dropped (`src/…`, `vendor/…`); else the frames of `context.event.details.stackTrace` (Dart) |
| `http.request.method`, `url.path` | `context.api`, the path of the request's `API exception` line, `context.event.details.path`/`method` (mobile), or the url of `No route found for "GET https://…"`; ids as `{id}` |
| `http.response.status_code` | HTTP exceptions by class (`NotFoundHttpException` 404, `TooManyRequestsHttpException` 429…), other uncaught exceptions 500, else an exception `code` or `details.statusCode` between 400 and 599 |

`service.name` and `trace.id` are not written: the Leaneo log has neither.

#### `API exception` lines

Leaneo logs a request error twice: the exception (channel `request` or `app`), then `API exception` with only the
request path in `context.api`, a few milliseconds later. The converter holds an exception without path until the next
`API exception` line, at most 1 s (`API_EXCEPTION_DELAY_MS`): that line gives the exception its `url.path` and is not
written. So the error keeps its type, location and status and gets its endpoint, and a request is counted once.
An exception no `API exception` line follows is written as is; an `API exception` line no exception precedes is
written as `message` `API exception` with its path. Exceptions of concurrent requests may swap paths.

#### Personal data

Normalising drops `[…]` prefixes and replaces emails (`{email}`), uuids and long hex ids (`{id}`), IPv4 (`{ip}`) and
numbers of 3+ digits or with decimals (`{n}`), so one error keeps one type and no personal data is copied.
A detail with no letter (a duration…) is not written. Nothing else of `context` is carried over (form fields, user,
IP, device, tenant slug). Lines that are blank, not valid JSON, or have neither an exception class nor a message are
skipped and counted. `channel` is dropped once the lines are paired.

### `frontend-performance`

Converts a Monolog `frontend_performance.log` file (channel `frontend_performance`) to the NDJSON format of the
frontend metric log ([frontend_metric.md](frontend_metric.md)), for the `FRONTEND` schema.

#### Mapping

One line in, one `frontend_metric` line out.

| frontend_metric                                                          | Source                                       |
| ------------------------------------------------------------------------ | -------------------------------------------- |
| `@timestamp`                                                             | `datetime`, ISO 8601 in UTC (milliseconds)   |
| `name`, `source`, `route`, `previousRoute`, `status`, `startTime`, `duration`, `visibleDuration` | same keys of `context.metric`  |
| `requestCount`, `requestDuration`, `longFrameCount`, `longFrameDuration`, `addedNodes` | same keys of `context.metric.detail` |
| `identities`                                                             | `tid`, `aid` of `context.batch`, see below |

The other `context.batch` ids (session) and `detail.slowRequests` (urls) are dropped.
Lines that are blank, not valid JSON, or have no non-negative `context.metric.duration` are skipped and counted.

### `queries`

Converts a Monolog `queries.log` file (channel `query`, e.g. `storage/logs/queries/<env>-<date>.log`) to the NDJSON
format of the N+1 query log ([n_plus_one_log.md](n_plus_one_log.md)), for the `N_PLUS_ONE` schema.

#### Input

One Monolog line per request with a statement run 5 times or more, written by the `JsonFormatter` (since LE-17793):

```json
{"message":"Potential N+1 query detected","context":{"method":"GET","route":"api_process_get","path":"/api/v3/process/12345","user_uuid":"0b7c…","session_hash":"3f9a1c2b4d5e6f70","total_queries":140,"threshold":5,"repeated_queries":{"SELECT t0.id FROM etape t0 WHERE t0.id = ?":51}},"level_name":"WARNING","channel":"query","datetime":"2026-12-18T09:12:03.418204+00:00"}
```

Older logs, one line per statement with `context.count` and `context.sql`, are read too, in both the `LineFormatter`
and the `JsonFormatter`:

```
[2026-11-27T02:43:49.519419+00:00] query.WARNING: Potential N+1 query detected {"method":"POST","path":"/api/prestataire/create_prestataire","count":51,"sql":"SELECT t0.id AS id_1, t0.name AS name_2 FROM menu_item t0 WHERE t0.id = ?"} []
```

#### Mapping

One `n_plus_one_log` line out per entry of `context.repeated_queries` (or per old line).

| n_plus_one_log        | Source                                                                           |
| --------------------- | -------------------------------------------------------------------------------- |
| `@timestamp`          | `datetime`, ISO 8601 in UTC (milliseconds)                                       |
| `http.request.method` | `context.method`, upper-cased                                                    |
| `url.path`            | `context.path` without query string, numeric and UUID segments replaced by `{id}` |
| `db.query.text`       | key of `context.repeated_queries` (old: `context.sql`), normalised (see below), 4000 characters |
| `db.query.count`      | value of `context.repeated_queries` (old: `context.count`)                       |

`route` (Symfony route name), `user_uuid`, `session_hash`, `total_queries` and `threshold` are dropped.

Normalising replaces string literals (`'…'`) and numbers by `?`, a list of placeholders `IN (?, ?, ?)` by `IN (?)`,
and collapses whitespace. Identifiers (`t0`, `id_1`, `"col1"`) and placeholders (`?`, `$1`) are kept. So one query
keeps one text whatever its parameters and no value is copied; a JSON key in raw SQL (`->>'type'`) becomes `?` too.

A statement without text or without a positive integer count is left out. Lines that are blank, not a Monolog line,
or have no statement left are skipped and counted.

#### Example

The 2026-11-27 test log (old format): 43063 lines converted, 0 skipped; 67 statements on 33 endpoints (1584 paths before ids are
replaced); 1.29 million repeated runs, up to 1000 in one request.

## Adding an add-on

1. Create `apps/api/src/modules/add-ons/plugins/<id>/` with a manifest, one `LineConverter` per converter and an
   `index.ts` default-exporting the `AddOnPlugin`.
2. Add specs for the converters (`convertWith` in `add-ons.testing.ts` runs one the way uploads are converted).
3. Add a section to this file.

No other module, constant or web file changes.
