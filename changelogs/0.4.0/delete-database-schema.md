# Delete Schema DATABASE

## Currently

- `DATABASE` is one of the analysis schemas in [analysis-schema.constants.ts](../../packages/constants/src/analysis-schema.constants.ts) (`API`, `QUERY`, `BUG`, `DATABASE`, `FRONTEND`). It analyzes a connected PostgreSQL database (`pg_stat_*`, `pg_stat_statements`) and is the only schema that needs a stored database connection.
- Database ([schema.prisma](../../apps/api/prisma/schema.prisma)):
  - `Analysis.databaseData` → model `DatabaseAnalysisData` (table `database_analysis_data`);
  - model `Database` (table `databases`, encrypted `connection`);
  - model `DatabaseQueryStats` (table `database_query_stats`, last `pg_stat_statements` snapshot per database);
  - existing `analyses`, `rules`, `issues`, subjects… rows with `schema = 'DATABASE'`; `DATABASE` rules seeded in [seed.ts](../../apps/api/prisma/seed.ts).
- API (`apps/api/src/modules`):
  - module [databases/](../../apps/api/src/modules/databases/) (CRUD `/rest/databases`, DTOs, repository) and [database-connections/](../../apps/api/src/modules/database-connections/) (Postgres inspection, stats, error mapping);
  - rule handlers [rules/handlers/database/](../../apps/api/src/modules/rules/handlers/database/) (slow/long-running query, lock wait, dead tuples, seq scan, unused index, cache hit, workload…);
  - metric handlers [metrics/handlers/database/](../../apps/api/src/modules/metrics/handlers/database/);
  - `DATABASE` branches in analyses ([analyses.service.ts](../../apps/api/src/modules/analyses/analyses.service.ts), [analysis-context.factory.ts](../../apps/api/src/modules/analyses/analysis-context.factory.ts), `create-analysis.dto.ts`, constants/types), add-ons types, and module wiring in `app.module.ts`, `rules.module.ts`, `metrics.module.ts`.
- Shared packages:
  - `AnalysisSchema.DATABASE`, `SubjectType.DATABASE` (and possibly `TABLE`, `INDEX`, `ROLE` if only used by this schema);
  - permission `MANAGER_DATABASE` (`manager:database`, stored in `groups.permissions`);
  - error codes `DATABASE_*` (connection failed, host unreachable, timeout, auth, SSL, not found, already exists, in use);
  - database-only rule types (e.g. `DATABASE_WORKLOAD`) and [database.types.ts](../../packages/types/src/database.types.ts).
- Web (`apps/web/src`):
  - routes [app/databases/](../../apps/web/src/app/databases/) and the "Databases" sidebar item in [navigation.constants.ts](../../apps/web/src/shared/lib/navigation.constants.ts);
  - module [modules/databases/](../../apps/web/src/modules/databases/) (list, create, detail, delete, connection fields, inspect dialog, select, service, hooks);
  - [database-schema-page.tsx](../../apps/web/src/modules/repos/components/schema-pages/database-schema-page.tsx), [database-trend-chart.tsx](../../apps/web/src/modules/metrics/components/database-trend-chart.tsx), and `DATABASE` entries in analyses form/header/service, groups, jobs, issues, sort and analysis-schema constants.
- Docs: [rules.md](../../docs/rules.md), [users.md](../../docs/users.md).

## Acceptance Criteria

- [x] `DATABASE` is no longer an analysis schema: no tab, form option, menu, route, rule, metric or permission left
- [x] Database connections, their API, encryption key and stored data are removed
- [x] Other schemas (`API`, `QUERY`, `BUG`, `FRONTEND`) and jobs work as before
- [x] Migration drops the database tables
- [ ] `DATABASE` analyses, rules, metrics, subjects and the `manager:database` permission are deleted from the data

## Solutions

- [x] Deleted modules `databases/`, `database-connections/`, rule and metric handlers `database/`, web `app/databases/`, `modules/databases/`, schema page, trend chart and database rule configs, `seed/pg-stat-statements.demo.sql`.
- [x] Shared packages: removed `AnalysisSchema.DATABASE`, subject types `QUERY` / `TABLE` / `INDEX` / `DATABASE` / `ROLE`, the 48 database rule types, 9 database metric types, `manager:database`, `DATABASE_*` error codes, `DatabaseSortField`, `DatabaseConnectionMode` / `DatabaseCheckType` / `DatabaseCheckStatus`, `database.types.ts`, `AnalysisDetail.database`, env `DATABASE_CONNECTION_KEY`.
- [x] `AnalysisContext` is a single `{ schema, logPath }` type; `LogAnalysisSchema` / `JobAnalysisSchema` replaced by `AnalysisSchema`; rule config fields only used by database rules removed; API `pg` dependency and `pg_stat_statements` Postgres flags dropped.
- [x] Migration `remove_database_schema` drops `database_analysis_data`, `databases`, `database_query_stats`.
- [ ] Follow-up migration deletes `DATABASE` analyses, rules, metrics, the database subjects and `manager:database` from `groups.permissions`.
