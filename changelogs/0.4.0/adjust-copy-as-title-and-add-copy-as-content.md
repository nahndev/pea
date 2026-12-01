# Adjust `Copy as title` and add a `Copy as content` button

## Currently

- The issue detail page ([issue-detail-view.tsx](../../apps/web/src/modules/issues/components/issue-detail-view.tsx)) has a single copy button, [IssueCopyButton](../../apps/web/src/modules/issues/components/issue-copy-button.tsx), next to the breadcrumbs.
- **Copy as title** copies one line built inline in the view: `[<rule label>] <subject description> - <detail>`.
  - `<detail>` is the issue description, or the rule description when the issue has none.
  - The subject (e.g. a full SQL query) and the detail can be long, so the "title" is often too long to paste as a ticket title.
- No way to copy the rest of the issue (rule, subject, severity, status, count, raised time) as a ticket body: it has to be copied field by field from the card.
- The button label is hard-coded to `Copy as title` and swaps to `Copied` for 2s after a click, so a second button needs its own label.

## Acceptance Criteria

- [x] Adjust `Copy as title` to `[<ruleLabel>] <subject.name> - <subject.context>` (no ` - ` when `context` is empty)
- [x] Add `Copy details` copying `<subject.description>`

## Solutions

- [x] `subjects` gets `name` (short name) and `context` (short context) columns, both capped at 120 chars; `description` stays the full value and the uuid source
  - `API`, `DEFAULT`: `name` = description, no context
  - `PAGE`: `[page-load][spa] /checkout` → `/checkout` - `[page-load][spa]`
  - `QUERY`: `<VERB> <table>` (e.g. `SELECT users`) - the statement
  - `ERROR`: error type - location, read from the log since the group can't be split back
- [x] Subjects saved before get their summary on the next analysis; until then `name` falls back to `description`
- [x] `IssueCopyButton` takes a `label`; the detail page shows `Copy as title` and `Copy details`
