# Improve UI: click a table row instead of its text

## Currently

- Every list is a shadcn `Table` from [@tomato/ui](../../packages/ui/src/components/table.tsx). `TableRow` highlights the whole row on hover (`hover:bg-muted/50`), so every row looks clickable, but most only react on a small text link.
- Only the link text opens the item (a `Link` in one cell, `hover:underline`); a click elsewhere on the row does nothing:
  - [repo-list-view.tsx](../../apps/web/src/modules/repos/components/repo-list-view.tsx): repo name.
  - [database-list-view.tsx](../../apps/web/src/modules/databases/components/database-list-view.tsx), [log-source-list-view.tsx](../../apps/web/src/modules/log-sources/components/log-source-list-view.tsx), [group-list-view.tsx](../../apps/web/src/modules/groups/components/group-list-view.tsx), [condition-list-view.tsx](../../apps/web/src/modules/conditions/components/condition-list-view.tsx), [rule-list-view.tsx](../../apps/web/src/modules/rules/components/rule-list-view.tsx): name / description.
  - [user-list-view.tsx](../../apps/web/src/modules/users/components/user-list-view.tsx): user name, plus a second link to the group.
  - [job-list-view.tsx](../../apps/web/src/modules/jobs/components/job-list-view.tsx): job name, plus the **Run** button.
  - [job-histories.tsx](../../apps/web/src/modules/job-histories/components/job-histories.tsx): start time, plus a second link to the job.
  - [job-history-detail-view.tsx](../../apps/web/src/modules/job-histories/components/job-history-detail-view.tsx) tasks: the analysis title, only when an analysis was created.
  - [metric-history-table.tsx](../../apps/web/src/modules/metrics/components/metric-history-table.tsx): two links per row.
  - [chart-settings-view.tsx](../../apps/web/src/modules/charts/components/chart-settings-view.tsx): metric link, plus buttons.
- No link at all on the main cell: [analysis-list-view.tsx](../../apps/web/src/modules/analyses/components/analysis-list-view.tsx) (repo page) shows the title as plain text; only small **Issues** / **Metrics** links in the last column open the analysis.
- Three tables already open on a row click, each with its own copy of the code (`className="cursor-pointer"` + `onClick` → `router.push`, skipped when the click is on an `a` / `input`):
  - [metric-list-view.tsx](../../apps/web/src/modules/metrics/components/metric-list-view.tsx), [metric-results-table.tsx](../../apps/web/src/modules/metrics/components/metric-results-table.tsx) (also skips its checkbox), [issue-list-view.tsx](../../apps/web/src/modules/issues/components/issue-list-view.tsx).
  - The row itself works only with a plain mouse click: no keyboard (Tab / Enter) on the row, no Ctrl / Cmd / middle click to open in a new tab; only the inner `Link` gets those.
- Rows with their own controls (Run button, checkbox, buttons, second link) must keep them working without also opening the row.

## Acceptance Criteria

- [x] A click anywhere on a row of a list opens its item, in every table that has a detail page.
- [x] Ctrl / Cmd / Shift or middle click on a row opens the item in a new tab.
- [x] Links, buttons, switches and checkboxes inside a row keep their own action; selecting text in a row does not open it.
- [x] The main cell keeps a `Link`, so the item still opens with the keyboard and screen readers.

## Solutions

- [x] New [LinkTableRow](../../apps/web/src/shared/components/link-table-row.tsx): `TableRow` with an `href`, `cursor-pointer`, `onClick` / `onAuxClick`; a plain row when `href` is missing. The decision is the pure `rowLinkAction` ([row-link.ts](../../apps/web/src/shared/lib/row-link.ts), tested): skips clicks on `a, button, input, select, textarea, label, [role=checkbox], [role=switch], [data-row-link-ignore]`, on a text selection and right clicks.
- [x] Used by 16 tables: repos, databases, log sources, groups, conditions, rules, users, jobs (Run button kept), job history (job link kept), job run tasks (only rows with an analysis), metric history (repo link kept), chart settings (switches kept), analyses of a repo, metrics, metric results (checkbox kept) and issues. The three copies of the old `onClick` + `router.push` are removed.
- [x] Analyses of a repo: the title is now a link to the analysis (opens its issues), the row opens it too.
- [x] No row gets `tabIndex`: one tab stop per row stays on its `Link`, no duplicate stops for screen readers.
