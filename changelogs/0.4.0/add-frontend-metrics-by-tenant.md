# Add frontend performance metrics grouped by tenant (`tid`)

## Currently

- The Leaneo `frontend_performance.log` carries the tenant id in every line at `context.batch.tid` (with `sessionId`, `aid`, `sentAt`), see the sample in [add-frontend-performance-schema.md](../0.3.0/add-frontend-performance-schema.md):

  ```json
  {"message":"page-load","context":{"metric":{"route":"/synthese/:id?","status":"settled","duration":12183,"visibleDuration":3729,…},"batch":{"sessionId":"01a1…","tid":"33c1bde5-2fab-4c17-9689-8556bf4058e7","aid":"de6a…"}},…}
  ```

- The tenant is lost before analysis:
  - [frontend-performance.converter.ts](../../apps/api/src/modules/add-ons/plugins/leaneo/frontend-performance.converter.ts) maps the line to a `frontend_metric` line (`PageLoad` in [leaneo.types.ts](../../apps/api/src/modules/add-ons/plugins/leaneo/leaneo.types.ts)) and drops `batch` on purpose.
  - The `frontend_metric` format ([frontend_metric.md](../../docs/frontend_metric.md)) has no tenant field and says not to put personal data in the file.
  - `frontendPageLoads` ([frontend-page-loads.ts](../../apps/api/src/modules/files/frontend-page-loads.ts)) reads only `name`, `source`, `route`, `previousRoute`, `status`, `duration`, `visibleDuration`, `requestCount` and `longFrameDuration`.
- `FRONTEND` metrics ([metrics.constants.ts](../../apps/api/src/modules/metrics/metrics.constants.ts)) come in two kinds:
  - Overall, one value per analysis: `P50`/`P90`/`P95`, `FROM_ROUTE_P50`/`P90`/`P95`, `VISIBLE_P95`, `LONG_FRAME_P95`, `REQUEST_COUNT_P95`, `PAGE_LOAD_COUNT` and `ABORTED_PAGE_LOAD_RATE` (`FRONTEND_AGGREGATE_BY_METRIC_TYPE`).
  - Per page (subject `PAGE`): `PAGE_FROM_ROUTE_P95` and `PAGE_RELOAD_P95` ([page-percentile.handler.ts](../../apps/api/src/modules/metrics/handlers/frontend/page-percentile.handler.ts)). These are in `SUBJECT_METRIC_TYPES`, so they have no trend line.
- A `MetricResult` has a single optional `subject`. `SubjectType` (`DEFAULT`, `API`, `ERROR`, `PAGE`, `QUERY`) has no tenant, and nothing stores a tenant's name: only the raw `tid` uuid is known.
- So no one can see whether one tenant loads slower than the others, or which tenant drives the overall P95. Only the mix of all tenants is measured.

## Acceptance Criteria

- [x] Support metrics by `tid`
- [x] Title should include structure [context:tid:<id>] -> ex: P95 duration of [context:tid:12121212121]
- [x] On display in issue or metric, display by LookupText with mapping by [context:tid:12121212121] to display value with key is `tid`, id is `12121212121`
- [x] Propose precise terminology.

## Solutions

- [x] `frontend_metric` format ([frontend_metric.md](../../docs/frontend_metric.md)): optional `context.tid`; the Leaneo converter keeps `batch.tid` there and still drops the session and account ids
- [x] `frontendPageLoads` exposes `tid` (`context` read as JSON, so any other shape reads as no tenant instead of breaking the file)
- [x] `SubjectType.CONTEXT`: description is the context token `[context:<key>:<value>]` (e.g. `[context:tid:33c1…]`), summarized as name `<value>`, context `<key>`
- [x] Metrics `TENANT_P50` / `TENANT_P90` / `TENANT_P95` (`FRONTEND`, ms, seeded): page load duration percentile per tenant, slowest first, without aborted loads; in `SUBJECT_METRIC_TYPES` (no trend line)
- [x] Web titles: labels `P50/P90/P95 duration per tenant`; one tenant result is `P95 duration of [context:tid:<id>]`
- [x] `LookupText` / `useLookupText` (`@/modules/lookups`): each context token shown as the display of the lookup with the same key and value, raw without one; used for the subject in issues (list, detail) and metrics (results, trend series, filters, history). Copies and exports keep the raw token
- [x] `GET /rest/lookups` also open to `repo:view`
- [x] Terminology: context key / value / token / subject, tenant, per-tenant metric, lookup, display, LookupText, see [identities.md](../../docs/identities.md)
- [x] Docs: [identities.md](../../docs/identities.md), [frontend_metric.md](../../docs/frontend_metric.md), [add-ons.md](../../docs/add-ons.md)
