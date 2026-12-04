# Improve UI of metrics page same as issues page

## Currently

- The page [analyses/[id]/metrics](../../apps/web/src/app/analyses/[id]/metrics/page.tsx) renders [metrics-view.tsx](../../apps/web/src/modules/metrics/components/metrics-view.tsx): the summary cards, the trend chart, then a **Results** section.
- Results is a flat `Table` with fixed columns ([metric-results-table.tsx](../../apps/web/src/modules/metrics/components/metric-results-table.tsx)): a checkbox to show the series in the trend chart, Metric, Subject, Value, Unit, Conditions.
  - The subject (SQL, endpoint, page) is a small mono line cut off by `truncate` in a `w-1/4` column, so long subjects can't be read.
  - Each condition is a gate badge plus a phrase ("Fails above 100 over average of passed runs (80)") that is also cut off by `truncate`.
  - Sorting is done through the column headers (`SortableTableHead`).
- Filters ([metric-result-filters.tsx](../../apps/web/src/modules/metrics/components/metric-result-filters.tsx)) are 2 `Select`s above the table (metric, endpoint), one value each, with no "clear all" button.
- There is no total result count in the header.
- The issues page was redesigned in [improve-ui-of-issues-list-page.md](./improve-ui-of-issues-list-page.md). That page should be the reference:
  - A sticky left sidebar of filter sections that collapse, with **Clear all filters**.
  - A top bar with the total count and a sort control (field `Select` + asc / desc), in place of sortable headers.
  - One card per item, so long data wraps. Titles go through [issue-description.tsx](../../apps/web/src/modules/issues/components/issue-description.tsx) (numbers, endpoints, paths, classes, code lines). Subjects go through [issue-subject-content.tsx](../../apps/web/src/modules/issues/components/issue-subject-content.tsx) (SQL highlighted and formatted, endpoints like Postman, error groups as logs).
  - These components live in the issues module, so the metrics module can't import them (web modules expose only their `index.ts`). They would need to be exported, or moved to `shared/`.

## Acceptance Criteria

- [x] Should apply same UI for /analyses/:id/metrics by /analyses/:id/issues page
- [x] Results use a left filter sidebar (Metric, Subject) that collapses per section, marks the active value and shows **Clear all filters** once a filter is set. Only the option lists scroll, under their titles.
- [x] The top bar shows the total count, how many results are in the trend chart, and a sort control in place of sortable headers.
- [x] Each result is a card: the metric (link for managers), its value, the subject formatted by kind (SQL, endpoint, log), and every condition in full. Picking a card still adds it to the trend chart, with the same unit rule.
- [x] The page is as wide as the issues page.
- [x] Results can be filtered by **Passed** or **Failed**: failed when a condition failed, passed when there are conditions and none failed. Results without condition match neither.
- [x] Split metric-chart into /analyses/:id: the summary cards and the trend chart move to a new **Overview** tab. The Metrics tab keeps only the results, and picked results open in the overview chart.

## Solutions

- [x] Shared with the issues page, moved from the issues module (`git mv`):
  - [filter-sidebar.tsx](../../apps/web/src/shared/components/filter-sidebar.tsx): `FilterSidebar`, `FilterSection`, `FilterOption`, taken out of [issue-filters.tsx](../../apps/web/src/modules/issues/components/issue-filters.tsx).
  - [sort-select.tsx](../../apps/web/src/shared/components/sort-select.tsx): `SortSelect`, a generic field select + asc / desc button (was `IssueSort`). `DEFAULT_SORT` moves to `sort.constants.ts`.
  - [subject-content.tsx](../../apps/web/src/shared/components/subject-content.tsx) (`SubjectContent`), [rich-text.tsx](../../apps/web/src/shared/components/rich-text.tsx) (`RichText`), [http-endpoint.tsx](../../apps/web/src/shared/components/http-endpoint.tsx), [code-tokens.tsx](../../apps/web/src/shared/components/code-tokens.tsx), [copy-button.tsx](../../apps/web/src/shared/components/copy-button.tsx), and their logic in `shared/lib` ([rich-text.ts](../../apps/web/src/shared/lib/rich-text.ts), [subject-format.ts](../../apps/web/src/shared/lib/subject-format.ts), tested).
- [x] [metrics-view.tsx](../../apps/web/src/modules/metrics/components/metrics-view.tsx): only the results, as a 2-column grid with a sticky sidebar (its own height, so the Metric and Subject lists scroll). Picked results show **Show in trend chart (n)** and **Clear** in the top bar. The page sets `data-wide`.
- [x] [/analyses/:id](../../apps/web/src/app/analyses/[id]/page.tsx) no longer redirects to issues: it renders [metric-trends-view.tsx](../../apps/web/src/modules/metrics/components/metric-trends-view.tsx) (summary cards + trend chart). [analysis-header.tsx](../../apps/web/src/modules/analyses/components/analysis-header.tsx) gets an **Overview** tab first.
- [x] Status filter: `status` (`MetricEvaluationStatus`) on [ListMetricResultsQueryDto](../../apps/api/src/modules/metrics/dto/list-metric-results-query.dto.ts), passed down to [metric-results.repository.ts](../../apps/api/src/modules/metrics/metric-results.repository.ts) as a filter on the evaluations (tested). On the web, a **Status** section opens the sidebar, with the gate badges (`GATE_STATUS_STYLE`, now exported by the analyses module).
- [x] The value in a result card is a small pill colored by unit: durations blue, percentages orange, counts accent.
- [x] Picks travel in `?series=<key>~<limit>,…` ([metric-series.ts](../../apps/web/src/modules/metrics/metric-series.ts) `formatSeriesParam` / `parseSeriesParam`, tested), so the chart keeps the dashed condition limits. **Reset** in the chart goes back to the default series.
- [x] [metric-result-card.tsx](../../apps/web/src/modules/metrics/components/metric-result-card.tsx) replaces `metric-results-table.tsx`. Conditions go through `RichText`, so thresholds and baselines stand out.
- [x] [metric-result-filters.tsx](../../apps/web/src/modules/metrics/components/metric-result-filters.tsx): links in place of 2 `Select`s. They keep the `#metric-results-heading` anchor and the scroll position.
- [x] Frontend only, no API change.
