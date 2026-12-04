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

- [ ] Should apply same UI for /analyses/:id/metrics by /analyses/:id/issues page
- [ ]
- [ ]

## Solutions

- [ ]
- [ ]
- [ ]
