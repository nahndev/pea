# Improve UI of issues list page

## Currently

- The page [analyses/[id]/issues](../../apps/web/src/app/analyses/[id]/issues/page.tsx) renders [issue-list-view.tsx](../../apps/web/src/modules/issues/components/issue-list-view.tsx), a flat `Table` with the columns: checkbox, Severity, Rule (rule label + subject), Details, Status (+ platform links), Count, Raised.
- Filters ([issue-filters.tsx](../../apps/web/src/modules/issues/components/issue-filters.tsx)) are 3 `Select`s above the table (status, severity, rule), one value each. They show no count per value and have no "clear all" button.
- The table gives no overview: no total issue count in the header, and nothing shows how issues are spread across severities, rules or statuses.
- Rows that share a subject show up as unrelated lines. The subject is a small mono line under the rule, cut off by `truncate`.
- Each row is crowded and truncated: the details text is cut to one line in a fixed-width table, and status and platform links are packed into one cell.
- Selection only supports Export and "Clear selection (n)". There is no bulk action on the selected issues, such as changing their status.
- Reference (SonarQube issues page): [improve-ui-of-issues-list-page.png](./improve-ui-of-issues-list-page.png)
  - Left sidebar of filter facets (Software Quality, Severity, Clean Code Attribute, Status…) that collapse, with a count for each value and **Clear All Filters**.
  - Top bar: select-all checkbox, **Bulk Change**, keyboard navigation between issues, total issue count and effort.
  - Issues grouped under their file path, with one card per issue: the title as a link, quality + severity badges, attribute and tags on the right, and a footer with status, assignee, line, effort and age.

## Acceptance Criteria

- [x] Make UI same with Jira instead of using table
- [x] For more space and easy to read
- [x] Filters sit in a left sidebar: one section per filter (status, severity, rule) that collapses, the active value is marked, and **Clear all filters** appears once a filter is set.
- [x] Issues are grouped under their subject, and each one is a card. The title wraps to 2 lines, and the rule, severity, status, platform links, count and raised date are all visible.
- [x] The status of an issue can be changed directly from its card.
- [x] The top bar keeps select all on the page, Export and Clear selection, and adds the total issue count and a sort control.

## Solutions

- [x] [issue-list-view.tsx](../../apps/web/src/modules/issues/components/issue-list-view.tsx): the `Table` is replaced by a 2-column grid. The filter sidebar is sticky on `lg` and stacks above the list on smaller screens. The top bar, subject groups and pagination stay the same as before.
- [x] [issue-card.tsx](../../apps/web/src/modules/issues/components/issue-card.tsx): a new card per issue. The details text is the link to the issue, and the footer has the severity, the [status select](../../apps/web/src/modules/issues/components/issue-subject-status-select.tsx) (new `size` prop) and the platform links, with the count and raised date on the right.
- [x] [issue-groups.ts](../../apps/web/src/modules/issues/issue-groups.ts) (tested): `groupIssuesBySubject` groups consecutive issues of the same subject and keeps the order set by the sort.
- [x] [issue-filters.tsx](../../apps/web/src/modules/issues/components/issue-filters.tsx): each value is a `Link` that toggles the filter (a click on the active value clears it), and the ordering is kept.
- [x] [issue-sort.tsx](../../apps/web/src/modules/issues/components/issue-sort.tsx): a sort field `Select` plus an ascending / descending button replace the sortable column headers. It still saves the ordering cookie (`SortTable.ISSUES`).
- [x] Frontend only, no API change. Counts per filter value (like SonarQube facets) would need a new aggregate endpoint and are left out.
