# Add tenant page metrics

## Currently

- 7 `FRONTEND` metrics measure a page on a tenant, one result per page × tenant (see [dimensions.md](../../docs/dimensions.md#page-on-tenant)):
  - `TENANT_PAGE_FROM_ROUTE_P95`, `TENANT_PAGE_RELOAD_P95` (load duration), `TENANT_PAGE_VISIBLE_P95`, `TENANT_PAGE_LONG_FRAME_P95` (ms)
  - `TENANT_PAGE_REQUEST_COUNT_P95`, `TENANT_PAGE_LOAD_COUNT` (count), `TENANT_PAGE_ABORTED_RATE` (%)
  - Subject: a `COMPOSITE` of the page and the tenant (`DIMENSION` subject, shown by its alias), e.g. `[page-load][route] /agenda · Acme`.
- One handler, `TenantPageHandler` ([tenant-page.handler.ts](../../apps/api/src/modules/metrics/handlers/frontend/tenant-page.handler.ts)), driven by `TENANT_PAGE_METRIC_BY_TYPE` ([metrics.constants.ts](../../apps/api/src/modules/metrics/metrics.constants.ts)): one aggregate per metric over the loads of the page × tenant, an optional load filter and a minimum of loads (`MIN_BREAKDOWN_LINES` = 20, 1 for the load count); the 50 highest values are kept (`MAX_TENANT_PAGE_SUBJECTS`).
  - An aggregate only sees the loads of one page × tenant: nothing can compare a tenant with the same page on every tenant.
- What the metrics don't tell:
  - A page slow for one tenant only: `TENANT_PAGE_*_P95` give its absolute value, not how far it is from the page on the other tenants.
  - How many people are hit: accounts (`aid`) are only counted as dimension values of each result, not measured.
  - The typical load: only P95, noisy with 20–100 loads per page × tenant; no median, no share of slow loads.
  - Why it is slow: the request time, the DOM size and the number of long frames of a load are not measured.
- Data available ([frontend_metric.md](../../docs/frontend_metric.md)):
  - read by `frontendPageLoads` ([frontend-page-loads.ts](../../apps/api/src/modules/files/frontend-page-loads.ts)): `duration_ms`, `visible_ms`, `long_frame_ms`, `request_count`, `is_aborted`, `is_from_route`, `page`, `dimensions` (`tid`, `aid`);
  - kept by the Leaneo converter but not read yet: `requestDuration`, `longFrameCount`, `addedNodes`, `startTime`.
- Constraints:
  - Metric config only holds `include` / `exclude` subjects ([metric-config.ts](../../apps/api/src/modules/metrics/metric-config.ts)): a threshold inside a metric (e.g. "loads over 5 s") must be a constant.
  - Each metric adds up to 50 results per frontend analysis; the existing page rules use 5 s (`SLOW_PAGE`), 2.5 s (`SLOW_VISIBLE_PAGE`), 1 s (`LONG_FRAME_PAGE`), 50 requests (`CHATTY_PAGE`), 30 % (`ABORTED_PAGE`) ([seed.ts](../../apps/api/prisma/seed.ts)).
- Candidates discussed: P95 relative to the page on every tenant, share of slow loads, accounts affected, P50; then request duration, backend share, added nodes and long frame count.

## Acceptance Criteria

- [x] Show when a page is slow for one tenant only, against the same page on every tenant
- [x] Measure the typical load (median) and the share of slow loads of a page on a tenant
- [x] Count the accounts hit by a page on a tenant

## Solutions

- [x] 4 `FRONTEND` metrics (seeded, `SUBJECT_METRIC_TYPES`, subject page × tenant like the others):
  - `TENANT_PAGE_P95_RATIO` (%): P95 load duration of the page on the tenant ÷ P95 of the page on every load; 100 % = like the others, a condition `> 150` flags a tenant-only slowness
  - `TENANT_PAGE_P50` (ms): median load duration
  - `TENANT_PAGE_SLOW_RATE` (%): loads over `SLOW_LOAD_MS` = 5 s (the `SLOW_PAGE` default), aborted loads left out
  - `TENANT_PAGE_ACCOUNT_COUNT` (count): distinct valid `aid`, no minimum of loads
- [x] `TenantPageMetric.pageAggregate` ([metrics.constants.ts](../../apps/api/src/modules/metrics/metrics.constants.ts)): aggregate of the page over every load, joined as `page_value` in [tenant-page.handler.ts](../../apps/api/src/modules/metrics/handlers/frontend/tenant-page.handler.ts)
- [x] Left for later: request duration, backend share, added nodes and long frame count (need `requestDuration`, `addedNodes`, `longFrameCount` in `frontendPageLoads`)
- [x] Docs: [dimensions.md](../../docs/dimensions.md#page-on-tenant)
