# Implement composite subject

## Currently

- A metric result and an issue each belong to exactly one subject:
  - `MetricResult.subjectUuid` is optional and single, unique per `analysisResultId` + `metricId` + `subjectUuid` ([schema.prisma](../../apps/api/prisma/schema.prisma)).
  - `Issue.subjectUuid` is required and single; `IssueSubject` (status, Jira links) is unique per `ruleId` + `subjectUuid`.
  - A handler returns `MetricMeasurement { value, subject? }` with one `SubjectSource` ([metric-handler.types.ts](../../apps/api/src/modules/metrics/handlers/metric-handler.types.ts)).
- A subject is one thing (`API`, `PAGE`, `ERROR`, `QUERY`, `CONTEXT`, `DEFAULT`, see [subject.ts](../../apps/api/src/modules/subjects/subject.ts)). Its `description` joins several fields of the log line and is its key: `uuid` is a uuid v5 of `type:description`.
  - `API`: `method route`; `PAGE`: `[name][source] route`; `ERROR`: `service: type at location`; `CONTEXT`: `[context:<key>:<value>]` (e.g. `[context:tid:33c1…]`).
  - The parts are not stored: `name` / `context` are split back from the description for titles.
- Frontend performance now needs a metric measured on two subjects at once, a page **and** a tenant (e.g. P95 of `/agenda` for tenant `33c1…`):
  - `PAGE_FROM_ROUTE_P95` / `PAGE_RELOAD_P95` group by page only ([page-percentile.handler.ts](../../apps/api/src/modules/metrics/handlers/frontend/page-percentile.handler.ts)).
  - `TENANT_P50` / `P90` / `P95` group by tenant only ([tenant-percentile.handler.ts](../../apps/api/src/modules/metrics/handlers/frontend/tenant-percentile.handler.ts)).
  - Nothing can hold "page × tenant" as one subject while still linking to the existing `PAGE` and `CONTEXT` subjects.
- Everything keyed by one subject would break if a result had several subjects:
  - the trend series key `metricId:subjectUuid` ([metric-series.ts](../../apps/web/src/modules/metrics/metric-series.ts));
  - the metric `include` / `exclude` filters, which match `subject.uuid` exactly (`filterBySubject` in [metric-config.ts](../../apps/api/src/modules/metrics/metric-config.ts));
  - `IssueSubject` status, Jira links and exports.
- Filtering results by one dimension (all pages of a tenant, all tenants of a page) would need to parse descriptions.
- Page × tenant can be large (pages × tenants per analysis), and a percentile over a few loads is noise; per-subject metrics are capped elsewhere (`MAX_ERROR_SUBJECTS`, `MAX_N_PLUS_ONE_SUBJECTS` = 50 in [metrics.constants.ts](../../apps/api/src/modules/metrics/metrics.constants.ts)).
- Proposed direction (to confirm): a `COMPOSITE` subject made of existing subjects (`subject_parts`), its uuid derived from the parts, so one result / issue still has one subject.

## Acceptance Criteria

- [x] Add composite subjects
- [x] Support filter by composite subjects
- [x] Add new metrics base on composite subjects (page + tenant)
- [x] Instead of [context:tid:12121212121] -> change to [subject:12121212121]]

## Solutions

- [x] DB ([schema.prisma](../../apps/api/prisma/schema.prisma), migration `add_subject_parts`): `subject_parts` (`subject_uuid`, `position`, `part_uuid`), the ordered parts of a composite subject; a part can't be deleted while used
- [x] `SubjectType.COMPOSITE` ([subject.ts](../../apps/api/src/modules/subjects/subject.ts)): `createCompositeSubject(parts)`; description is one subject token `[subject:<part uuid>]` per part (e.g. `[subject:<tenant>] [subject:<page>]`), so the uuid only depends on the parts; name / context join the parts' ones with ` · `. The tenant subject keeps `[context:tid:<id>]`: it is the lookup key
- [x] Saving: parts are saved as subjects before the composite, then linked; `SubjectView.parts` returned with every subject (results, history, trends, issues, filters)
- [x] Filters: metric `include` / `exclude` and the results `subjectUuid` filter match a composite subject by any part; filter options list the parts of composite subjects too
- [x] Metrics `TENANT_PAGE_FROM_ROUTE_P95`, `TENANT_PAGE_RELOAD_P95` (`FRONTEND`, ms, seeded): P95 per tenant × page, ≥ 20 settled loads (`MIN_TENANT_PAGE_LOADS`), 50 slowest (`MAX_TENANT_PAGE_SUBJECTS`)
- [x] Web: `SubjectText` / `useSubjectText` expand part tokens then resolve lookups (`Acme [page-load][route] /agenda`); tooltips, copies and exports use `expandSubject` (no uuid tokens, context tokens raw)
- [x] Docs: [identities.md](../../docs/identities.md), [frontend_metric.md](../../docs/frontend_metric.md)
