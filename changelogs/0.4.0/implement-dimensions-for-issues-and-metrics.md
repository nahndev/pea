# Implement dimensions for issues and metrics

## Currently

- A tenant can only be analyzed as a subject, and only for frontend performance (see [dimensions.md](../../docs/dimensions.md)):
  - `SubjectType.CONTEXT`: description is the token `[context:<key>:<value>]` (`createContextSubject` in [subject.ts](../../apps/api/src/modules/subjects/subject.ts)).
  - The only key is `tid`, hard-coded: `frontend_metric` keeps `context.tid` ([frontend_metric.md](../../docs/frontend_metric.md)), read by `frontendPageLoads` as `FRONTEND_TID_COLUMN` ([frontend-page-loads.ts](../../apps/api/src/modules/files/frontend-page-loads.ts)).
  - Each breakdown is its own metric type and handler: `TENANT_P50` / `P90` / `P95` (subject `CONTEXT`), `TENANT_PAGE_FROM_ROUTE_P95` / `TENANT_PAGE_RELOAD_P95` (subject `COMPOSITE` tenant × page). A new id (e.g. `aid`) means new metric types again.
  - Being subjects, tenants get statuses, conditions and trend lines they don't need.
- The other schemas drop the ids of their log lines:
  - The Leaneo converters ([slow-api.converter.ts](../../apps/api/src/modules/add-ons/plugins/leaneo/slow-api.converter.ts), [exceptions.converter.ts](../../apps/api/src/modules/add-ons/plugins/leaneo/exceptions.converter.ts), [queries.converter.ts](../../apps/api/src/modules/add-ons/plugins/leaneo/queries.converter.ts)) read `context` only for the measure and keep no id.
  - `api_metric`, `bug_log` and `n_plus_one_log` ([docs](../../docs/)) have no field for them.
- Issues and metric results keep nothing but their subject and value:
  - `Issue`: `subjectUuid`, optional `description`; `IssueSubject` (status, Jira links) is unique per `ruleId` + `subjectUuid` ([schema.prisma](../../apps/api/prisma/schema.prisma)).
  - Most facts aggregate many log lines (percentiles, error groups, N+1 detections), each with its own ids, so "which tenants is this slow / failing for" is lost.
- "Context" already means four things, so it can't name this feature:
  - the `context` field of the raw Monolog line (`context.metric`, `context.batch` with `username`, `clientIp`…);
  - `Subject.context`, the short qualifier of a subject name (e.g. `[page-load][route]`);
  - `AnalysisContext`, the handler input (schema + log path);
  - `SubjectType.CONTEXT` and the `[context:<key>:<value>]` token.
- Readable names already live outside the logs: Lookup data maps `key` + `value` to `display` (`tid` / `33c1…` → `Acme`), resolved by `LookupText` / `SubjectText`.

## What changes

- Every issue and metric result is computed from JSON log lines.
- Those lines carry ids such as `tid`, `aid`… which are lost when they become issues / metric results.
- Keep them as **dimensions**: post-processed, opaque ids attached to each issue / metric result, for later analysis.

## Terminology

| Term                | Meaning                                                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Fact**            | An issue or a metric result: one finding or one measure, in one analysis                                                              |
| **Subject**         | What facts are grouped and acted on by: status, Jira links, conditions, trend lines                                                   |
| **Dimension**       | Post-processed data attached to a fact, for later analysis; never raw log data                                                        |
| **Dimension type**  | Kind of id a dimension holds, e.g. `tid` (tenant), `aid` (account)                                                                    |
| **Dimension value** | `{ type, value, count, measure? }`: one opaque id, the log lines of the fact with it, and (metrics only) the measure over those lines |
| **Breakdown**       | The dimension values of a metric result with their `measure`, e.g. P95 per tenant                                                     |
| **Lookup**          | `type` + `value` → `display`; the only place readable names come from                                                                 |
| **Dimension token** | `[dimension:<type>:<value>]`, a dimension value written in text (copies, exports)                                                     |

## Acceptance Criteria

- [x] Save dimensions for issues and metric results
- [x] Dimensions are JSON values
- [x] Every dimension value includes its `type`
- [x] Dimensions are post-processed data, not raw log data: only ids / uuids that identify nothing by themselves
- [x] The model is:
  - `issue` / `metric result` represents a specific issue or measure (fact).
  - `subject` groups facts for a particular case.
  - `dimension` is supplementary information for later analysis.

## Solutions

- [x] `@tomato/constants` ([dimension.constants.ts](../../packages/constants/src/dimension.constants.ts)):
  - `DimensionType` (`as const`): `TENANT: 'tid'`, `ACCOUNT: 'aid'` (`sessionId` left out: uuid but no analysis value)
  - `DIMENSION_VALUE_PATTERN`: uuid or numeric id; a value of an unknown type or not matching is dropped, so emails, IPs, names, urls never get in
  - `MAX_DIMENSION_VALUES` = 20 per type (most frequent first), `MIN_BREAKDOWN_LINES` = 20 for a `measure`
- [x] `@tomato/types`: `DimensionValue { type; value; count; measure? }` on `IssueView`, `MetricResultView`, `MetricHistoryItemView`
- [x] DB (migration `add_dimensions`):
  - `issues.dimensions` and `metric_results.dimensions`: `JSONB`, default `[]`, GIN index (`jsonb_path_ops`)
  - renamed in code only (`@map`), DB columns kept to keep their data: `Lookup.type` (column `key`), `Subject.qualifier` (column `context`)
  - `Lookup.type` limited to `DimensionType`, `Lookup.value` to `DIMENSION_VALUE_PATTERN`
- [x] Log formats: optional `dimensions: { tid?, aid? }` in `frontend_metric` (replaces `context.tid`), `api_metric`, `bug_log`, `n_plus_one_log`
- [x] Converters: `extractDimensions` ([extract-dimensions.ts](../../apps/api/src/modules/add-ons/extract-dimensions.ts)) in the 4 Leaneo converters, `tid` / `aid` of `context.batch` (else `context`); the samples only show them in `frontend_performance.log`
- [x] DuckDB readers expose `dimensions` (read as JSON, a malformed value reads as none)
- [x] Handlers: `dimensionValues` / `wholeFileDimensions` ([log-dimensions.ts](../../apps/api/src/modules/files/log-dimensions.ts)) in every rule and metric handler (not issue counts)
  - issues: `count` per value, over the lines the rule counts (e.g. 5xx for `ROUTE_ERROR_RATE`, requests over the threshold for `SLOW_API`)
  - metric results: `count`, and `measure` (breakdown) with at least `MIN_BREAKDOWN_LINES` lines
- [x] Replace the tenant subjects:
  - P95 per tenant = breakdown of `P95`; page × tenant = breakdown of `PAGE_RELOAD_P95` / `PAGE_FROM_ROUTE_P95`
  - removed `TENANT_P50` / `P90` / `P95`, `TENANT_PAGE_FROM_ROUTE_P95`, `TENANT_PAGE_RELOAD_P95` (`OBSOLETE_METRICS` in seed), `SubjectType.CONTEXT`; the seed deletes unused `CONTEXT` subjects and the composites using them
  - kept `COMPOSITE` for subject × subject (e.g. query × endpoint)
  - trade-off: no condition / trend line per tenant
- [x] API: `dimension=<type>:<value>` filter (repeatable, validated, `@>` on the GIN index) on issues and metric results
- [x] Web:
  - dimension chips under the subject (issues list, metric results, history; all on the issue page): lookup display, count, measure for metric results; a chip adds its filter, active filters are removable
  - copies / exports: `Dimensions` field `[dimension:tid:<id>]×12` (Copy details, Markdown, CSV, Jira description); `LookupText` resolves dimension tokens
  - Lookup data form: dimension type select, value checked as an opaque id
- [x] Titles stay subject-only (Copy as title, Jira summary, trend labels)
  - a breakdown value is titled `<metric label> · <subject> · [dimension:<type>:<value>]` (chip tooltip, e.g. `P95 duration · Acme`); `METRIC_CONTEXT_LABEL` removed
  - `[subject:<uuid>]` stays the storage key of `COMPOSITE` subjects, expanded by `expandSubject`, never shown
- [x] Docs: [dimensions.md](../../docs/dimensions.md) (was `lookups.md`), formats in [docs](../../docs/), [add-ons.md](../../docs/add-ons.md)
