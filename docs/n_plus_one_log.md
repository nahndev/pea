# n_plus_one_log format

The **N+1 query log** of an `N_PLUS_ONE` analysis (upload field `n_plus_one_log`, required, max 50 MB).
It is NDJSON: one JSON object per line, one line per SQL statement run several times while serving one request
(an N+1 query), with flat keys from [Elastic Common Schema](https://www.elastic.co/guide/en/ecs/current/index.html)
and the [OpenTelemetry database conventions](https://opentelemetry.io/docs/specs/semconv/database/database-spans/).

```json
{"@timestamp":"2026-11-27T02:43:49.519Z","http.request.method":"POST","url.path":"/api/prestataire/create_prestataire","db.query.text":"SELECT t0.id AS id_1, t0.name AS name_2 FROM menu_item t0 WHERE t0.id = ?","db.query.count":51}
```

## Fields

| Field                 | Type    | Meaning                                                                         |
| --------------------- | ------- | ------------------------------------------------------------------------------- |
| `db.query.text`       | string  | The SQL statement, values as placeholders (`?`, `$1`), see below                |
| `db.query.count`      | integer | Times the statement ran during the request, at least 1                          |
| `http.request.method` | string  | HTTP method of the request                                                      |
| `url.path`            | string  | Route template without query string, ids as `{id}`                              |
| `@timestamp`          | string  | When it was logged, ISO 8601; accepted, not used yet                            |
| `trace.id`            | string  | Id of the request; accepted, not used yet                                       |
| `dimensions`          | object  | Opaque ids of the request (`tid`, `aid`), see [dimensions.md](dimensions.md)    |

- A line needs `db.query.text` and a `db.query.count` of at least 1; others are ignored.
  A line that is not valid JSON makes the whole file unreadable.
- `db.query.count` is not in ECS nor OpenTelemetry: it says how many times one request ran the statement.
- Keys are flat (`"db.query.text": "…"`), not nested objects.
- A **statement** (subject `QUERY`) is `db.query.text` with its whitespace collapsed. Put values as placeholders,
  so one query keeps one text whatever its parameters: `WHERE id = ?`, not `WHERE id = 42`.
- An **endpoint** (subject `API`) is `<http.request.method> <url.path>` as in [api_metric.md](api_metric.md);
  without `url.path` the line has none.
- One line is one **detection**: a statement repeated in one request. The same statement repeated in 10 requests is 10 lines.
- Do not put personal data in the file (values in the SQL, user, ip…): nothing reads it.

## What reads it

`nPlusOneQueries` in `apps/api/src/modules/files/n-plus-one-queries.ts` exposes `statement`, `endpoint` and
`repeats` (`db.query.count`) to DuckDB.

| Consumer                                                                     | Uses                                |
| ---------------------------------------------------------------------------- | ----------------------------------- |
| `N_PLUS_ONE_QUERY`, `HEAVY_N_PLUS_ONE` rules                                 | `statement`, `endpoint`, `repeats`  |
| `N_PLUS_ONE_ENDPOINT` rule                                                   | `endpoint`, `statement`, `repeats`  |
| `N_PLUS_ONE_COUNT`, `N_PLUS_ONE_QUERY_COUNT`, `N_PLUS_ONE_ENDPOINT_COUNT` metrics | all lines, `statement`, `endpoint` |
| `REPEATED_QUERY_COUNT`, `QUERY_REPEATS_P95`, `MAX_QUERY_REPEATS` metrics     | `repeats`                           |
| `QUERY_N_PLUS_ONE_COUNT`, `ENDPOINT_N_PLUS_ONE_COUNT` metrics (50 most detected) | `statement`, `endpoint`         |

## Producing the file

Turn on the **Leaneo add-on** in the new analysis form to upload a Leaneo Monolog `queries.log` instead,
see [add-ons.md](add-ons.md).
