# Improve information of issue

## Currently

- The issue detail page ([issue-detail-view.tsx](../../apps/web/src/modules/issues/components/issue-detail-view.tsx)) shows one card:
  - A detail line: the issue `description`, or the rule `description` when the issue has none (plain text, no [RichText](../../apps/web/src/shared/components/rich-text.tsx))
  - A `dl` with `Rule` (link to `/rules/:id` for `MANAGER_RULE`), `Subject`, `Severity`, `Status` (select for `REPO_ANALYSIS`), `Tickets` (only when linked), `Count`, `Raised`
- `Subject` is `expandSubject(subject)` in one `font-mono text-xs` line with `break-all`: long SQL / error groups are unformatted and hard to read; it doesn't use [SubjectContent](../../apps/web/src/shared/components/subject-content.tsx) like the card in the list.
- The API returns only what `IssueView` ([issue.types.ts](../../packages/types/src/issue.types.ts)) has: `id`, `severity`, `description`, `subject`, `issueSubject` (status + links), `issueCount`, `createdAt`, `rule` (`id`, `schema`, `type`, `description`).
- Information that exists in the DB but is not shown:
  - The analysis / analysis result that raised the issue (`analysisResultId` → `Analysis.title`, `schema`, repo), and when that run happened
  - The subject kind, name and qualifier (`Subject.type`, `name`, `qualifier`), its identity, and the parts of a composite subject
  - The rule config (thresholds) that made the subject an issue
  - When the issue subject was first raised and last updated (`IssueSubject.createdAt` / `updatedAt`); `Raised` is only this issue's `createdAt`, and there is no "last seen"
- `Count` is the number of issues of the same rule + subject across runs, but the page doesn't list those runs, so there is no history (when it appeared, if it is getting worse).
- No metric values (the facts behind the issue, e.g. duration, occurrences) are shown, so the reader can't tell why the rule fired.
- `Copy details` ([issue-details.ts](../../apps/web/src/modules/issues/issue-details.ts)) copies only the fields above, so a ticket made from it has the same gaps.

## Acceptance Criteria

- [ ]
- [ ]
- [ ]

## Solutions

- [ ]
- [ ]
- [ ]
