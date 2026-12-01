# Add export button for issues page

## Currently

- The issues page ([issue-list-view.tsx](../../apps/web/src/modules/issues/components/issue-list-view.tsx)) shows an analysis' issues in a paginated table (`PAGE_SIZE` per page) with filters ([issue-filters.tsx](../../apps/web/src/modules/issues/components/issue-filters.tsx)) for `Status`, `Severity`, `Rule` and sortable columns.
- Columns: `Severity`, `Rule` (with the subject description below it), `Details`, `Status`, `Count`, `Raised`.
- There is no way to get the issues out of the app:
  - only one page is loaded at a time ([issues.service.ts](../../apps/web/src/modules/issues/services/issues.service.ts) `list` sends `limit`/`offset`)
  - sharing the result (report, ticket, spreadsheet) means copying row by row, or opening each issue and using `Copy details`
- No export/download exists elsewhere in the web app yet.

## Acceptance Criteria

- [x] In /analyses/:id/issues support choice issues with checkbox button
- [x] In /analyses/:id/issues add button `export`
- [x] When click button `export` show popup include `record-picker` and `submit` buttons
- [x] Export support to `Export to clipboard`
- [x] Export support to `Export to csv`

## Solutions

- [x] Shadcn `Checkbox` and `RadioGroup` in `@tomato/ui`
- [x] Row checkboxes and a header "select page" checkbox in [issue-list-view.tsx](../../apps/web/src/modules/issues/components/issue-list-view.tsx); the selection keeps across pages and filters, with `Clear selection (n)`
- [x] [issue-export-dialog.tsx](../../apps/web/src/modules/issues/components/issue-export-dialog.tsx): record picker `Selected issues` / `This page` / `All issues matching the filters` (with counts), then `Export to clipboard` or `Export to CSV`
- [x] `All` loads every page through `issuesService.listAll` (`limit` 100, the API max), with the current filters and ordering
- [x] Pure helpers in [issue-export.ts](../../apps/web/src/modules/issues/issue-export.ts), with unit tests:
  - clipboard: Markdown, one `## <Copy as title>` section per issue with the `Copy details` body
  - CSV: `Title, Rule, Severity, Status, Count, Raised, Details, Subject`, card labels, UTF-8 BOM for Excel, formula-like cells prefixed with `'` (log content is untrusted)
