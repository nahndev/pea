# Add new schema: `N+1 Query`

## Currently

- `AnalysisSchema` in [analysis-schema.constants.ts](../../packages/constants/src/analysis-schema.constants.ts) has `API`, `QUERY`, `BUG` and `FRONTEND`; nothing detects N+1 queries (the same SQL statement run many times, with only its parameters changing, while serving one request).
- `QUERY` reads the same `api_metric` upload as `API` (`LOG_FILE_FIELD_BY_SCHEMA` in [analyses.constants.ts](../../apps/api/src/modules/analyses/analyses.constants.ts)). It has no rule or metric handlers of its own: [rules/handlers/](../../apps/api/src/modules/rules/handlers/) and [metrics/handlers/](../../apps/api/src/modules/metrics/handlers/) only have `api`, `bug`, `frontend` (and `common` for metrics).
- No upload format carries SQL statements:
  - [api_metric.md](../../docs/api_metric.md) has `ts`, `method`, `route`, `status`, `ms` per request;
  - [bug_log.md](../../docs/bug_log.md) and [frontend_metric.md](../../docs/frontend_metric.md) do not have them either.
  - The live `pg_stat_statements` source was removed with the [DATABASE schema](delete-database-schema.md), and it could not group queries by request anyway.
- `SubjectType` ([subject-type.constants.ts](../../packages/constants/src/subject-type.constants.ts)) is `DEFAULT`, `API`, `ERROR`, `PAGE`; `QUERY` was removed with `DATABASE`.
- The Leaneo add-on ([leaneo.manifest.ts](../../apps/api/src/modules/add-ons/plugins/leaneo/leaneo.manifest.ts)) converts `slow_api.log`, `exceptions.log` and `frontend_performance.log`. None of them logs the queries of a request, and no Leaneo log with them is known yet (e.g. Doctrine SQL logger / profiler output).
- A new schema means touching the same places as [Frontend performance](../0.3.0/add-frontend-performance-schema.md):
  - `schema` is a `VarChar(20)` in `Analysis`, `Rule`, `Metric`, `MetricCondition` ([schema.prisma](../../apps/api/prisma/schema.prisma)), so no column change is needed;
  - [create-analysis.dto.ts](../../apps/api/src/modules/analyses/dto/create-analysis.dto.ts), `LOG_FILE_FIELD_BY_SCHEMA`, [seed.ts](../../apps/api/prisma/seed.ts) (rules, metrics, conditions);
  - jobs' `analysis_tasks.schema` and the resources it reads ([resources/](../../apps/api/src/modules/resources/));
  - web `Record<AnalysisSchema, …>` maps fail the build until the new schema is added: label ([analysis-schema.constants.ts](../../apps/web/src/shared/lib/analysis-schema.constants.ts)), trend chart ([trend-chart.factory.tsx](../../apps/web/src/modules/metrics/components/trend-chart.factory.tsx)), repo schema page ([repo-schema-page.factory.tsx](../../apps/web/src/modules/repos/components/schema-pages/repo-schema-page.factory.tsx)), file field in the analysis form ([analyses.constants.ts](../../apps/web/src/modules/analyses/analyses.constants.ts)).
- Open question: a new `N_PLUS_ONE` schema, or implement it inside the existing (empty) `QUERY` schema.

## Acceptance Criteria

- [x] Add new schema `N+1 Query`
- [x] Define input json format (as standlize)
- [x] Add Leaneo Add-on with json `storage/logs/queries/test-2026-11-27.log`
- [x] Add rules
- [x] Add metrics

## Solutions

- [x] New schema `N_PLUS_ONE` (label "N+1 query", repo tab `/repos/:id/n-plus-one`; schema slugs are now kebab-case) and subject `QUERY` (a SQL statement); `QUERY` stays as is. `schema` is a `VarChar(20)`, so no migration
- [x] New `n_plus_one_log` NDJSON format ([n_plus_one_log.md](../../docs/n_plus_one_log.md)): one statement repeated in one request per line, flat ECS / OpenTelemetry keys `db.query.text`, `db.query.count`, `http.request.method`, `url.path`, `@timestamp`; read by `nPlusOneQueries` through DuckDB
- [x] Upload: `POST /analyses` takes `n_plus_one_log` for `N_PLUS_ONE` (`LOG_FILE_FIELD_BY_SCHEMA`), web form shows an **N+1 query log** input
- [x] Leaneo add-on converter `queries` reads the Monolog `LineFormatter` (and `JsonFormatter`) `queries.log`; path ids become `{id}`, SQL literals and `IN (…)` lists become `?` so one query keeps one text and no value is copied ([add-ons.md](../../docs/add-ons.md#queries))
- [x] Rules ([rules/handlers/n-plus-one/](../../apps/api/src/modules/rules/handlers/n-plus-one/)), new config field `maxRepeats`, at most 100 issues each (`MAX_N_PLUS_ONE_ISSUES`):

  | Rule | Violation when | Subject | Seed |
  | --- | --- | --- | --- |
  | `N_PLUS_ONE_QUERY` | a statement is repeated in ≥ `minCount` requests | `QUERY` | medium, `10` |
  | `HEAVY_N_PLUS_ONE` | a statement runs > `maxRepeats` times in one request | `QUERY` | high, `100` |
  | `N_PLUS_ONE_ENDPOINT` | an endpoint has ≥ `minCount` N+1 detections | `API` | low, `20` |

- [x] Metrics ([metrics/handlers/n-plus-one/](../../apps/api/src/modules/metrics/handlers/n-plus-one/)): `N_PLUS_ONE_COUNT`, `N_PLUS_ONE_QUERY_COUNT`, `N_PLUS_ONE_ENDPOINT_COUNT`, `REPEATED_QUERY_COUNT`, `QUERY_REPEATS_P95`, `MAX_QUERY_REPEATS`, per subject `QUERY_N_PLUS_ONE_COUNT` / `ENDPOINT_N_PLUS_ONE_COUNT` (50 most detected), plus the issue counts; trend defaults to distinct statements and endpoints
- [x] Seeded conditions for `N_PLUS_ONE`: blocker issues > 0, high issues > 0. Seed no longer lists the removed `DATABASE` metric types in the default trend
- [x] Web: rule labels and config forms, metric labels, trend chart and repo tab
- [x] Checked on `test-2026-11-27.log` (20.8 MB): 43063 lines converted, 0 skipped; 67 statements on 33 endpoints (1584 paths before ids are replaced), 1.29 M repeated runs, max 1000 in one request; the defaults raise 58 + 12 + 26 issues
