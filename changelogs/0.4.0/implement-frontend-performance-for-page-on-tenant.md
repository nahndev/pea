# Implement frontend performance for page on tenant

## Currently

- Since [implement-dimensions-for-issues-and-metrics.md](implement-dimensions-for-issues-and-metrics.md), a tenant (`tid`) is a **dimension**, not a subject (see [identities.md](../../docs/identities.md)):
  - `TENANT_P50` / `P90` / `P95` and `TENANT_PAGE_FROM_ROUTE_P95` / `TENANT_PAGE_RELOAD_P95` were removed with the `CONTEXT` subjects.
  - Page × tenant now exists only as the **breakdown** of the per-page metrics `PAGE_FROM_ROUTE_P95` / `PAGE_RELOAD_P95` (subject `PAGE`, [page-percentile.handler.ts](../../apps/api/src/modules/metrics/handlers/frontend/page-percentile.handler.ts)): each page result stores `dimensions` `{ type: 'tid', value, count, measure? }`.
- What the breakdown can't do for one page on one tenant:
  - It is not a metric result of its own: no condition, no gate status, no trend line, no metric history row; its `measure` is only shown in a chip.
  - `measure` (the tenant's P95 on that page) is computed only with at least `MIN_BREAKDOWN_LINES` = 20 loads, and only the 20 most frequent tenants per page are kept (`MAX_DIMENSION_VALUES`, [dimension.constants.ts](../../packages/constants/src/dimension.constants.ts)): a slow but small tenant is dropped first.
  - The tables show 3 chips per result (`limit={3}` in [metric-results-table.tsx](../../apps/web/src/modules/metrics/components/metric-results-table.tsx) and [metric-history-table.tsx](../../apps/web/src/modules/metrics/components/metric-history-table.tsx)), ordered by load count, not by slowness.
  - Results can't be sorted by a tenant's measure.
- Looking at one tenant:
  - `?dimension=tid:<id>` on the analysis metrics keeps the page results where the tenant appears, but each row still shows the all-tenant page value; the tenant's own value is in a chip, possibly hidden after the first 3.
  - Nothing lists "the pages of tenant X, slowest first", nor compares a tenant's page with the same page for all tenants.
- Issues:
  - The page rules (`SLOW_PAGE`, `SLOW_VISIBLE_PAGE`, `LONG_FRAME_PAGE`, `CHATTY_PAGE`, `ABORTED_PAGE`, [page-rule.handler.ts](../../apps/api/src/modules/rules/handlers/frontend/page-rule.handler.ts)) compare the all-tenant value of a page with the threshold; their dimensions only hold load counts per tenant (no measure).
  - A page that is slow for one tenant only, but fast overall, raises no issue.
- Displays: tenant names come from Lookup data (`tid` / `<id>` → `Acme`) through `LookupText` / `DimensionChips` ([lookups module](../../apps/web/src/modules/lookups/)).
- Open points:
  - Is page × tenant a breakdown to read better (tenant view, sort, all values), or something to act on (conditions, trends, issues per tenant), which needs a subject (`COMPOSITE` page × tenant, against the dimension model)?
  - Which measures per page on tenant: P95 duration only, or also visible, long frames, request count, aborted rate?
  - Volume: pages × tenants per analysis, and the minimum loads for a meaningful percentile.

## Acceptance Criteria

- [x] For Frontend performance, add a lot `metrics` with `page` + `tenant`
- [x] Title should include information of tenant and page

## Solutions

- [x] Page × tenant is acted on (conditions, gate, trend, history), so it is a subject, not a breakdown: a `COMPOSITE` of the page and the tenant; dimensions stay for analysis
- [x] `SubjectType.DIMENSION` (`createDimensionSubject` in [subject.ts](../../apps/api/src/modules/subjects/subject.ts)): one dimension value as a subject, description `[dimension:tid:<id>]`, name `<id>`, qualifier `tid`; only a part of composites
- [x] Composite parts are joined with ` · ` (`SUBJECT_PART_SEPARATOR`): `[subject:<page>] · [subject:<tenant>]`, name `/agenda · <id>`
- [x] 7 `FRONTEND` metrics (seeded, `SUBJECT_METRIC_TYPES`), one `TenantPageHandler` ([tenant-page.handler.ts](../../apps/api/src/modules/metrics/handlers/frontend/tenant-page.handler.ts)) driven by `TENANT_PAGE_METRIC_BY_TYPE` ([metrics.constants.ts](../../apps/api/src/modules/metrics/metrics.constants.ts)):
  - `TENANT_PAGE_FROM_ROUTE_P95`, `TENANT_PAGE_RELOAD_P95`, `TENANT_PAGE_VISIBLE_P95`, `TENANT_PAGE_LONG_FRAME_P95` (ms)
  - `TENANT_PAGE_REQUEST_COUNT_P95`, `TENANT_PAGE_LOAD_COUNT` (count), `TENANT_PAGE_ABORTED_RATE` (%)
  - only loads with a valid `tid`; at least `MIN_BREAKDOWN_LINES` (20) loads per page × tenant (none for the load count); the 50 highest values (`MAX_TENANT_PAGE_SUBJECTS`)
  - results keep their dimensions (the tenant and the accounts of the loads)
  - `TENANT_PAGE_FROM_ROUTE_P95` / `TENANT_PAGE_RELOAD_P95` removed from `OBSOLETE_METRICS` in seed
- [x] Titles: `<metric> · <page> · [dimension:tid:<id>]`, e.g. `P95 load duration per page and tenant on reload · [page-load][route] /agenda · Acme`; subjects in tables, filters, trend labels and issues go through `LookupText`
- [x] Filters: the results subject filter lists the page and the tenant parts, so one tenant keeps all its pages (and one page all its tenants); `?dimension=tid:<id>` works too
- [x] Docs: [identities.md](../../docs/identities.md#page-on-tenant), [frontend_metric.md](../../docs/frontend_metric.md)
