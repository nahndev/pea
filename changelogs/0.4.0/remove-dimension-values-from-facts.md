# Remove dimension values from issues and metric results

## Currently

- A dimension has two roles today (see [identities.md](../../docs/identities.md)):
  - **Entity**: `dimensions` (`type` + `value`, `alias`, first / last seen), the `Dimensions` menu, and `DIMENSION` subjects (`subjects.dimension_id`) as the tenant part of the `TENANT_PAGE_*` composites; it gives a tenant its identity and its alias in titles (`… /agenda · Acme`).
  - **Values on every fact**: `issue_dimensions` (`count`) and `metric_result_dimensions` (`count`, `measure`), computed by `dimensionValues` / `wholeFileDimensions` ([log-dimensions.ts](../../apps/api/src/modules/files/log-dimensions.ts)) in 18 rule and metric handlers, linked by `DimensionsService.link`.
- The values on facts are almost empty in practice (local DB, 2026-12-01):

  | Schema | Issues with dimensions | Metric results with dimensions | With `measure` |
  | --- | --- | --- | --- |
  | API | 0 / 25 | 0 / 23 | 0 |
  | BUG | 0 / 27 | 0 / 58 | 0 |
  | N_PLUS_ONE | 0 / 96 | 0 / 94 | 0 |
  | FRONTEND | 1 / 3 | 23 / 64 | 0 |

  - Only `frontend_performance.log` carries `tid` / `aid`; the slow API, exception and query logs don't, and no change is planned.
  - `measure` (the breakdown) is never shown since the dimension chips left the tables.
- They overlap with the per tenant metrics: P95 of a page per tenant is both a breakdown of `PAGE_*_P95` and `TENANT_PAGE_P95` (13 `TENANT_PAGE_*` metrics), and only the metrics have conditions, gate, trend and history.
- What the values on facts cost:
  - one more DuckDB read of the log per handler (`dimensionValues` next to each query);
  - up to 40 join rows per fact (20 per type), created after each `createManyAndReturn` of issues / metric results ([issues.repository.ts](../../apps/api/src/modules/issues/issues.repository.ts), [metric-results.repository.ts](../../apps/api/src/modules/metrics/metric-results.repository.ts));
  - `?dimension=<id>` filters and their options (`GET /rest/analyses/:id/issues/dimensions`, `dimensions` of `metrics/filters`), `DimensionFilterSelects` on the issues and metric results, `DimensionChips` on the issue page, `Dimensions` in Copy details / exports;
  - `dimensions` in the 4 log formats, `extractDimensions` in the 4 Leaneo converters, the `dimensions` column of the 4 DuckDB readers;
  - two ways to look at a tenant (a dimension value of a fact, or a `DIMENSION` subject).
- Decision (option 2 of the review): keep the dimension **entity**, aliases and `DIMENSION` subjects; drop the dimension **values on facts**; tenant analysis goes through `TENANT_*` metrics (and later rules / other schemas as subjects).
- What still needs dimensions after that:
  - `TenantPageHandler` ([tenant-page.handler.ts](../../apps/api/src/modules/metrics/handlers/frontend/tenant-page.handler.ts)) reads `tid` / `aid` from the `dimensions` column of `frontendPageLoads`.
  - `SubjectsService.createMany` saves the dimension of each `DIMENSION` subject (`DimensionsService.save`); the seed links old `DIMENSION` subjects.
  - `DIMENSION_VALUE_PATTERN` / `DimensionType` keep personal data out of the converted file.

## Acceptance Criteria

- [x] Issues and metric results no longer carry dimension values (no join tables, no breakdown, no `measure`)
- [x] The dimension entity, aliases, `DIMENSION` subjects and the `Dimensions` menu are kept
- [x] Tenant analysis goes through subjects (`TENANT_PAGE_*` metrics)

## Solutions

- [x] DB: `issue_dimensions` and `metric_result_dimensions` dropped (migration to create with `pnpm migrate`); issues and metric results are created with `createMany` again
- [x] API: `dimensionValues` / `wholeFileDimensions` removed from the 18 rule and metric handlers (back to their version before dimensions); `DimensionsService` keeps `save` (dimension subjects), list, get and alias update; `link`, `toOptions`, the `?dimension=` filters and `GET /rest/analyses/:id/issues/dimensions` removed; `dimensions` removed from `IssueView`, `MetricResultView`, `MetricHistoryItemView`, `MetricResultFilterOptions`
- [x] Logs: only `frontend_metric` keeps `dimensions` (read by `TenantPageHandler`); the slow API, exception and query converters and the `api_metric`, `bug_log`, `n_plus_one_log` readers no longer handle it
- [x] Constants: `MAX_DIMENSION_VALUES` and `MIN_BREAKDOWN_LINES` removed; `MIN_TENANT_PAGE_LOADS` (20) in [metrics.constants.ts](../../apps/api/src/modules/metrics/metrics.constants.ts)
- [x] Web: dimension selects on the issues / metric results, chips on the issue page and `Dimensions` in Copy details / exports removed; the `Dimensions` menu stays
- [x] Docs: [identities.md](../../docs/identities.md), [frontend_metric.md](../../docs/frontend_metric.md), [add-ons.md](../../docs/add-ons.md), the other formats
- [x] Rename dimension → **identity** (the entity is no longer a dimension of facts): `Identity` model / `identities` table, `subjects.identity_id`, `SubjectType.IDENTITY` (`[identity:<type>:<value>]`), `IdentityType`, `IDENTITY_VALUE_PATTERN`, `Permission.MANAGER_IDENTITY` (`manager:identity`), `IDENTITY_NOT_FOUND`, `identities` field in `frontend_metric`, menu `Identities` (`/identities`), [identities.md](../../docs/identities.md); no data migration: the seed deletes the old `DIMENSION` / `CONTEXT` subjects with their results
