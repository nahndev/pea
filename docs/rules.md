# Analysis rules

A rule inspects the log file of an analysis and creates an issue when its condition is violated.
Rules are rows of the `rules` table (`type`, `description`, `config`) and are seeded by `apps/api/prisma/seed.ts`.

An analysis has one log file, the NDJSON request log described in [api_metric.md](api_metric.md); `file` and `path` are stored on the analysis.

## Schemas

Every analysis, rule and metric has a `schema` (`API`, `QUERY`, `BUG`, `FRONTEND` or `N_PLUS_ONE`, constant `AnalysisSchema`). A condition has no column of its own: its schema is the schema of its metric.
An analysis only runs the rules, measures the metrics and evaluates the conditions of its own schema, so an analysis of a schema with no rules or metrics completes with no issue.
`POST /analyses` takes a `schema` field next to `repo` and the log file; the list and trend endpoints of a repo (`GET /repos/:id/analyses`, `GET /repos/:id/metrics/trend`) take a `schema` query (default `API`),
and `GET /rules` and `GET /metrics` accept it as a filter. A repo has many analyses; its page shows one tab per schema, each with its own trend chart.

Configs can be edited from the `Rules` menu of the web app (`PATCH /rules/:id`). Only the fields a rule already has can be changed; changes apply to analyses run afterwards.

## Creating rules

`Create rule` on `/rules` opens a two-step form: pick a base rule, then set the title, severity and settings. The new rule keeps the schema of its base rule (`schema` in `POST /rules`).
`POST /rules` takes `{ type, description, severity, config }`. The new rule keeps the type of its base, so it uses the
same handler; `config` must contain exactly the fields of that type. Nothing links the new rule to the base after creation.
A second rule with the same type and title is rejected (`RULE_ALREADY_EXISTS`), which also keeps the seed from overwriting it.

## Severity

Every rule has a `severity` (`BLOCKER`, `HIGH`, `MEDIUM`, `LOW`, `INFO`, default `MEDIUM`), editable on `/rules/{id}`
(`PATCH /rules/:id` with `{ "severity": "HIGH" }`). An issue copies the severity of its rule when it is created,
so changing a rule never rewrites past results. Issues can be filtered by severity.

| Severity  | Rules (seed default)                                          |
| --------- | ------------------------------------------------------------- |
| `BLOCKER` | `ERROR_RATE`                                                  |
| `HIGH`    | `P90_FAILURE`, `P95_FAILURE`, `P99_FAILURE`, `ROUTE_ERROR_RATE` |
| `MEDIUM`  | `P50_FAILURE`, `AVG_LATENCY`, `SLOW_REQUEST_RATE`, `SLOW_ROUTE`, `LARGE_RESPONSE` |
| `LOW`     | `MAX_LATENCY`, `CLIENT_ERROR_RATE`, `SLOW_API`, `LARGE_RESPONSE_RATE` |

### Issue count metrics

Each severity has a metric (`BLOCKER_ISSUE_COUNT`, `HIGH_ISSUE_COUNT`, `MEDIUM_ISSUE_COUNT`, `LOW_ISSUE_COUNT`,
`INFO_ISSUE_COUNT`, handler `IssueCountHandler`) that counts the issues of the analysis result.
Conditions can use them like any metric. The seeded conditions fail on more than 0 blocker or high issues.

### Metric results

A metric handler (`MetricHandler.handle`) returns a list of measurements, `{ value, subject? }`. Each one is stored as its own
`MetricResult` (unique per result, metric and `subject`) and is evaluated against the condition of that metric.
`subject` is `''` for a value of the whole log and, for example, `GET /api/cart` for a per-endpoint value.
`PercentileHandler` and `IssueCountHandler` return one measurement; `EndpointPercentileHandler` (`ENDPOINT_P95`) returns one per endpoint.
The seeded condition fails when an endpoint P95 is above 3000 ms.

Every metric has a `unit` (`MILLISECOND` or `COUNT`, column `metrics.unit`) that decides how its values are formatted
and which metrics can share a chart.

### Managing metrics

The `Metrics` menu lists the metrics and `/metrics/{id}` edits the description and `isActive`
(`GET /metrics?isActive=`, `GET /metrics/:id`, `PATCH /metrics/:id`). A disabled metric (`isActive: false`) is not measured in
new analyses and cannot get new conditions (`METRIC_DISABLED`); the condition form only offers active metrics.
Results measured before it was disabled stay visible. The seed never changes `isActive` of an existing metric.

### Conditions

A condition (`MetricCondition`) fails a metric result when `value <operator> threshold` holds
(`GT`, `GTE`, `LT`, `LTE`; the threshold is in the unit of the metric). The `Conditions` menu lists them and `/conditions/{id}`
edits the operator, threshold and `isActive` (`GET /conditions`, `GET /conditions/:id`, `PATCH /conditions/:id`).
A disabled condition (`isActive: false`) is skipped when a result is evaluated, so it creates no evaluation and cannot fail the analysis;
the seed never changes `isActive` of an existing condition.
Changes apply to analyses run afterwards; stored evaluations keep the operator and threshold they were checked against.
`Create condition` on `/conditions` (`POST /conditions` with `{ metricId, operator, threshold }`) adds a condition
to a metric. It is created active, and a metric has at most one condition (unique `metricId`,
`METRIC_CONDITION_ALREADY_EXISTS`). The form is fed by `GET /metrics`.

### Trend chart

`GET /repos/:repoId/metrics/trend?limit=20&pick=<metricId>:<subject>` (repeat `pick`, up to 10) returns `{ series, points }`:
one series per picked `metric id + subject`, and per analysis (latest result) the value of that series.
`schema` is required in practice (default `API`) and limits the analyses to that schema. Without `pick` it returns the whole-file P50, P90 and P95 of that schema. On the Metrics tab, tick rows of "Results" to pick series. Metrics with different units cannot be mixed in one chart,
so rows of another unit are disabled; `Reset` goes back to P50/P90/P95.

## Config fields

| Field         | Meaning                                                      |
| ------------- | ------------------------------------------------------------ |
| `thresholdMs` | Duration limit in milliseconds                               |
| `maxPercent`  | Maximum allowed share of requests, in percent                |
| `minRequests` | Per-route rules only: skip routes with fewer requests (default `10`) |
| `minCount`    | Bug and N+1 rules only: minimum occurrences of an error, statement or endpoint |
| `minLoads`    | Frontend page rules only: skip pages with fewer loads        |
| `maxRequests` | `CHATTY_PAGE` only: maximum requests per page load           |
| `maxRepeats`  | `HEAVY_N_PLUS_ONE` only: maximum runs of a statement in one request |
| `maxKb`       | Response size rules only: maximum response body size in KB (1 KB = 1024 bytes) |

A rule with a missing or non-numeric required field produces no issue.

## Overall latency

One issue per analysis. Handler: `LatencyHandler`. Config: `thresholdMs`.

| Type           | Violation when                     | Default `thresholdMs` |
| -------------- | ---------------------------------- | --------------------- |
| `P50_FAILURE`  | median duration > threshold        | 500                   |
| `P90_FAILURE`  | 90th percentile > threshold        | 1000                  |
| `P95_FAILURE`  | 95th percentile > threshold        | 2000                  |
| `P99_FAILURE`  | 99th percentile > threshold        | 3000                  |
| `AVG_LATENCY`  | average duration > threshold       | 400                   |
| `MAX_LATENCY`  | slowest request > threshold        | 3000                  |

Issue example: `P90 1367.1ms exceeds threshold 1000ms`

## Request rates

One issue per analysis. Handler: `RateHandler`.

| Type                | Violation when                                  | Config                       | Default                           |
| ------------------- | ----------------------------------------------- | ---------------------------- | --------------------------------- |
| `SLOW_REQUEST_RATE` | share of requests slower than `thresholdMs` > `maxPercent` | `thresholdMs`, `maxPercent`  | `1000` ms, `5` %                  |
| `ERROR_RATE`        | share of 5xx responses > `maxPercent`           | `maxPercent`                 | `1` %                             |
| `CLIENT_ERROR_RATE` | share of 4xx responses > `maxPercent`           | `maxPercent`                 | `5` %                             |
| `LARGE_RESPONSE_RATE` | share of responses larger than `maxKb` > `maxPercent` | `maxKb`, `maxPercent` | `500` KB, `1` % |

Issue examples:

- `Slow request rate (>1000ms) 15.0% exceeds threshold 5%`
- `5xx error rate 1.5% exceeds threshold 1%`
- `Large response rate (>500 KB) 2.5% exceeds threshold 1%`

## Per-route

One issue per offending endpoint, worst first. An endpoint is `<http.request.method> <http.route>`,
e.g. `GET /api/cart`. Endpoints with fewer than `minRequests` requests are ignored.

| Type               | Violation when                         | Handler                 | Config                       | Default                  |
| ------------------ | -------------------------------------- | ----------------------- | ---------------------------- | ------------------------ |
| `SLOW_ROUTE`       | endpoint P95 > `thresholdMs`           | `SlowRouteHandler`      | `thresholdMs`, `minRequests` | `1500` ms, `10`          |
| `ROUTE_ERROR_RATE` | endpoint 5xx share > `maxPercent`      | `RouteErrorRateHandler` | `maxPercent`, `minRequests`  | `5` %, `10`              |
| `SLOW_API`         | any request of the endpoint > `thresholdMs` | `SlowApiHandler`   | `thresholdMs`                | `2000` ms                |
| `LARGE_RESPONSE`   | any response of the endpoint > `maxKb`  | `LargeResponseHandler`  | `maxKb`                      | `500` KB                 |

`SLOW_API` and `LARGE_RESPONSE` ignore `minRequests`: one request over the limit is enough. Issues are ordered by the slowest request, or the largest response.
The response size rules read `bytes` of the log ([api_metric.md](api_metric.md)); a log without it creates no issue.

Issue examples:

- `GET /api/cart P95 1594.7ms exceeds threshold 1500ms`
- `GET /api/cart 5xx error rate 6.1% exceeds threshold 5%`
- `GET /api/cart expected less than 2000ms, current max is 3372.5ms`
- `GET /api/export expected at most 500 KB, current max is 2048.0 KB (2 responses above)`

## Bug errors

`BUG` analyses read a bug log ([bug_log.md](bug_log.md)) instead of the request log. One issue per offending subject,
most frequent first, at most 100 per rule (`MAX_BUG_ISSUES`). An error (subject `ERROR`) is `<error.type> at <first application frame>`,
see [bug_log.md](bug_log.md).

| Type             | Violation when                                                         | Handler                | Default `minCount` |
| ---------------- | ---------------------------------------------------------------------- | ---------------------- | ------------------ |
| `CRITICAL_ERROR` | an error has at least `minCount` events at `critical`, `alert`, `emergency` or `fatal` | `ErrorGroupHandler`    | `1`                |
| `FREQUENT_ERROR` | an error has at least `minCount` events, any level                    | `ErrorGroupHandler`    | `100`              |
| `ERROR_ENDPOINT` | an endpoint (subject `API`) has at least `minCount` events             | `ErrorEndpointHandler` | `20`               |

Issue examples:

- `290 critical occurrences: Missing captcha`
- `Raised 1556 times: Not Found`
- `200 errors raised, 0 with a 5xx status`

## Frontend pages

`FRONTEND` analyses read a frontend metric log ([frontend_metric.md](frontend_metric.md)). The overall latency rules
(`P50_FAILURE`…`MAX_LATENCY`) measure settled page loads; seeded: `P50_FAILURE` `3000` ms (medium), `P95_FAILURE` `10000` ms (high).

The page rules create one issue per page (subject `PAGE`, `[name][source] route`), worst first, at most 100 per rule (`MAX_FRONTEND_ISSUES`).
Pages with fewer than `minLoads` loads are ignored. Handler: `PageRuleHandler`.

| Type                | Violation when                                    | Config                     | Default            |
| ------------------- | ------------------------------------------------- | -------------------------- | ------------------ |
| `SLOW_PAGE`         | page P95 load duration > `thresholdMs`            | `thresholdMs`, `minLoads`  | `5000` ms, `5`     |
| `SLOW_VISIBLE_PAGE` | page P95 time to visible > `thresholdMs`          | `thresholdMs`, `minLoads`  | `2500` ms, `5`     |
| `LONG_FRAME_PAGE`   | page P95 long frame time > `thresholdMs`          | `thresholdMs`, `minLoads`  | `1000` ms, `5`     |
| `CHATTY_PAGE`       | page P95 requests per load > `maxRequests`        | `maxRequests`, `minLoads`  | `50`, `5`          |
| `ABORTED_PAGE`      | share of aborted loads of the page > `maxPercent` | `maxPercent`, `minLoads`   | `30` %, `5`        |

Issue examples:

- `P95 load 11900.0ms exceeds threshold 5000ms`
- `P95 57.5 requests per load exceeds 50`
- `33.3% of loads aborted, above 30%`

## N+1 queries

`N_PLUS_ONE` analyses read an N+1 query log ([n_plus_one_log.md](n_plus_one_log.md)): one line per SQL statement
repeated in one request. One issue per offending subject, worst first, at most 100 per rule (`MAX_N_PLUS_ONE_ISSUES`).
A statement (subject `QUERY`) is the SQL text with values as placeholders.

| Type                  | Violation when                                                      | Handler                   | Config       | Default        |
| --------------------- | ------------------------------------------------------------------- | ------------------------- | ------------ | -------------- |
| `N_PLUS_ONE_QUERY`    | a statement is repeated in at least `minCount` requests             | `RepeatedQueryHandler`    | `minCount`   | medium, `10`   |
| `HEAVY_N_PLUS_ONE`    | a statement runs more than `maxRepeats` times in one request         | `RepeatedQueryHandler`    | `maxRepeats` | high, `100`    |
| `N_PLUS_ONE_ENDPOINT` | an endpoint (subject `API`) has at least `minCount` N+1 detections   | `NPlusOneEndpointHandler` | `minCount`   | low, `20`      |

Metrics (`NPlusOneStatHandler`, `NPlusOneOccurrencesHandler`): `N_PLUS_ONE_COUNT` (detections), `N_PLUS_ONE_QUERY_COUNT`
(distinct statements), `N_PLUS_ONE_ENDPOINT_COUNT`, `REPEATED_QUERY_COUNT` (sum of runs), `QUERY_REPEATS_P95`,
`MAX_QUERY_REPEATS`, and per subject `QUERY_N_PLUS_ONE_COUNT` and `ENDPOINT_N_PLUS_ONE_COUNT` (50 most detected), plus the
issue counts. The trend defaults to distinct statements and endpoints. Seeded conditions: blocker issues > 0, high issues > 0.

Issue examples:

- `Repeated in 3560 requests on 4 endpoints, up to 13 times per request`
- `Ran 1000 times in one request of GET /api/gamme/gamme_metriques, above 100`
- `10882 N+1 queries detected over 8 distinct statements, up to 33 runs per request`

On the 2026-11-27 Leaneo test log (see [add-ons.md](add-ons.md#queries)) the defaults raise 58 `N_PLUS_ONE_QUERY`, 12 `HEAVY_N_PLUS_ONE`
and 26 `N_PLUS_ONE_ENDPOINT` issues.

## Seed data behaviour

With the default config, the files in `seed/` trigger:

| File                        | Issues                                                                       |
| --------------------------- | ---------------------------------------------------------------------------- |
| `api_metric.healthy.jsonl`  | none                                                                         |
| `api_metric.degraded.jsonl` | P90, average, slow request rate, 5xx rate, 4 slow routes, 1 route 5xx rate   |
| `api_metric.critical.jsonl` | P50–P99, average, max, slow request rate, 6 slow routes, 6 slow APIs             |

## Adding a rule

1. Add the type to `RuleType` in `packages/constants/src/rule-type.constants.ts`.
2. Add it to `RULE_TYPE_LABEL` in `apps/web/src/modules/issues/issues.constants.ts`.
3. Reuse a handler (add an entry to `rules.constants.ts`) or create one implementing `RuleHandler`,
   and register it in `RuleHandlerFactory` and `RulesModule`.
4. Add the default row to `RULES` in `apps/api/prisma/seed.ts` and a section to this file.
5. Map the type to a `<Name>RuleConfig` component in `apps/web/src/modules/rules/components/rule-config/rule-config.factory.tsx`;
   a type without a component shows no config on `/rules/{id}`.
