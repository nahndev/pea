# Adjust export feature

## Currently

- The issues page ([issue-list-view.tsx](../../apps/web/src/modules/issues/components/issue-list-view.tsx)) has row checkboxes, a header "select page" checkbox and an `Export` button that opens [issue-export-dialog.tsx](../../apps/web/src/modules/issues/components/issue-export-dialog.tsx).
- The dialog has a record picker (radio group, with counts):
  - `Selected issues` — the checked issues (kept in React state across pages and filters)
  - `This page` — the issues of the current page
  - `All issues matching the filters` — loads every page through `issuesService.listAll` (`limit` `EXPORT_PAGE_SIZE` = 100, the API max), with the current filters and ordering
  - The default is `Selected issues` when something is checked, else `This page`.
- Two actions in the footer:
  - `Export to clipboard` — Markdown, one `## <Copy as title>` section per issue with the `Copy details` body (`issuesToMarkdown`)
  - `Export to CSV` — downloads `issues-<analysisId>.csv` with UTF-8 BOM (`issuesToCsv`)
- The exported fields are fixed in [issue-export.ts](../../apps/web/src/modules/issues/issue-export.ts) (`toIssueExportRow`): `Title, Rule, Severity, Status, Count, Raised, Details, Subject`, using the card labels and date format; the user cannot pick columns or format.
- Formula-like CSV cells are prefixed with `'` (log content is untrusted).
- The file name uses the analysis id only, not a readable name or date.
- Unit tests in [issue-export.test.ts](../../apps/web/src/modules/issues/issue-export.test.ts).

## Acceptance Criteria

- [x] Content of form should is list records `Rule`, Severity,Status, ....
- [x] Allow selected those
- [x] Only export with selected records

## Solutions

- [x] `IssueExportField` (values are `IssueExportRow` keys, in CSV order), `ISSUE_EXPORT_FIELD_LABEL`, `DEFAULT_ISSUE_EXPORT_FIELDS` (`Title`, `Rule`, `Details`, `Subject`) in [issues.constants.ts](../../apps/web/src/modules/issues/issues.constants.ts); `IssueExportScope` and `EXPORT_PAGE_SIZE` removed
- [x] [issue-export-dialog.tsx](../../apps/web/src/modules/issues/components/issue-export-dialog.tsx): the record picker is replaced by field checkboxes with an `All fields` toggle; the picked fields stay while the page is open
- [x] Exports only the issues checked in the table; `Export` is disabled when none is checked, and both actions when no field is picked
- [x] `issuesToMarkdown` / `issuesToCsv` in [issue-export.ts](../../apps/web/src/modules/issues/issue-export.ts) take the fields:
  - clipboard: `Copy details` layout with only the picked parts; issues split by `---` when `Title` is off
  - CSV: only the picked columns, always in the default order
- [x] `issuesService.listAll` and `useExportIssues` removed (no more `All issues matching the filters`)
