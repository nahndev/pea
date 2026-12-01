# Fix `Copy details` button to copy the issue detail

## Currently

- The issue detail page ([issue-detail-view.tsx](../../apps/web/src/modules/issues/components/issue-detail-view.tsx)) has two [IssueCopyButton](../../apps/web/src/modules/issues/components/issue-copy-button.tsx)s next to the breadcrumbs: `Copy as title` and `Copy details`.
- `Copy details` copies only `subject.description` (e.g. the full SQL query or error group), the same value shown in the `Subject` row.
- It does not copy the issue detail shown in the card:
  - the detail line: issue `description`, or the rule `description` when the issue has none
  - `Rule`, `Severity`, `Status`, `Count`, `Raised`
- So the copied text is not enough for a ticket body: the rest still has to be copied field by field from the card.

## Acceptance Criteria

- [x] `Copy details` copies the whole issue as a Markdown ticket body: detail line, `Rule`, `Severity`, `Status`, `Count`, `Raised`, then `Subject`
- [x] Values match the card (labels, not raw codes; same date format)
- [x] The subject is a code block so long SQL/errors stay readable

## Solutions

- [x] Pure `issueDetails` helper in [issue-details.ts](../../apps/web/src/modules/issues/issue-details.ts), next to `issueTitle`, with a unit test
- [x] The view passes the already formatted labels, so the copied text and the card stay in sync
