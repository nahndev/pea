# Exclude timeout detect from frontend performance metrics

## Currently

- `frontendPageLoads` ([frontend-page-loads.ts](../../apps/api/src/modules/files/frontend-page-loads.ts)) reads every `page-load` line with a `duration`; `status` is only checked for `aborted` (see [frontend_metric.md](../../docs/frontend_metric.md)).
  - `aborted`: kept as a load, `duration_ms` / `visible_ms` set to null so percentiles ignore them, counted in `is_aborted`.
  - Any other status (`settled`, or a load whose settle detection timed out) is read as a normal, settled load.
- When the browser can't detect that the page settled, the load ends at the detector's timeout: its `duration` is the timeout, not the real load time.
  - These loads push `P50` / `P90` / `P95`, `FROM_ROUTE_*`, `PAGE_FROM_ROUTE_P95` / `PAGE_RELOAD_P95`, `VISIBLE_P95`, `LONG_FRAME_P95`, `REQUEST_COUNT_P95` and the `TENANT_PAGE_*` metrics up.
  - They are counted in `PAGE_LOAD_COUNT` / `TENANT_PAGE_LOAD_COUNT` and in the denominator of `ABORTED_PAGE_LOAD_RATE` / `TENANT_PAGE_ABORTED_RATE`.
  - The page rules (`SLOW_PAGE`, `SLOW_VISIBLE_PAGE`, `LONG_FRAME_PAGE`, `CHATTY_PAGE`, `ABORTED_PAGE`, [page-rule.handler.ts](../../apps/api/src/modules/rules/handlers/frontend/page-rule.handler.ts)) raise issues on them.
- The Leaneo add-on ([frontend-performance.converter.ts](../../apps/api/src/modules/add-ons/plugins/leaneo/frontend-performance.converter.ts)) passes `context.metric.status` through as is.
- Open points:
  - How a timeout detect shows in the log: a `status` value (`timeout`?), a flag, or a `duration` equal to the detector's timeout.
  - Excluded everywhere (no load at all), or still counted in the load count / a dedicated timeout rate like aborted loads.
  - Rules too, or metrics only.

## Acceptance Criteria

- [x] All metrics, which don't target to timeout as P90, P50, .... should exclude it when summary

## Solutions

- [x] A timeout detect is `status` `timeout` with `duration` = the detector's cap (30000 ms), ~19% of loads in the prod logs
- [x] `frontendPageLoads` ([frontend-page-loads.ts](../../apps/api/src/modules/files/frontend-page-loads.ts)) drops them (case-insensitive), so every frontend metric, `TENANT_PAGE_*` metric and page rule ignores them, load counts and aborted rates included
- [x] No metric targets timeouts yet; a timeout rate would need its own source
- [x] Docs: [frontend_metric.md](../../docs/frontend_metric.md)
