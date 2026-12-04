# Adjust UI for issues

## Currently

- The issues list ([analyses/[id]/issues](../../apps/web/src/app/analyses/[id]/issues/page.tsx)) was redesigned in [improve-ui-of-issues-list-page.md](./improve-ui-of-issues-list-page.md), and [improve-ui-of-metrics-page.md](./improve-ui-of-metrics-page.md) moved the reusable parts to `shared/`. [issue-list-view.tsx](../../apps/web/src/modules/issues/components/issue-list-view.tsx) now has:
  - A layout that fills the screen on `lg` (`data-full-height`) and is 10% wider than other pages (`data-wide`). Only the list and the Rule filter scroll.
  - A filter sidebar ([filter-sidebar.tsx](../../apps/web/src/shared/components/filter-sidebar.tsx)): Status, Severity (open by default) and Rule (scrollable), with **Clear all filters**.
  - A top bar: select all, Export, Clear selection, the total count and the sort control ([sort-select.tsx](../../apps/web/src/shared/components/sort-select.tsx)).
- Each issue is a card ([issue-card.tsx](../../apps/web/src/modules/issues/components/issue-card.tsx)):
  - The title is the issue description, formatted by [rich-text.tsx](../../apps/web/src/shared/components/rich-text.tsx) (numbers, endpoints like Postman, paths, classes, code lines). It underlines on hover.
  - The content is the subject, shown by kind in [subject-content.tsx](../../apps/web/src/shared/components/subject-content.tsx): SQL highlighted with Prism and formatted with sql-formatter on demand, endpoints, error groups as logs. **Format** and **Copy** show only on hover.
  - The footer: severity badge, status select, occurrence count, "Last seen …" (from `createdAt`, the API has no last seen date), platform links.
  - The rule label is not shown on the card any more; only the Rule filter tells which rule raised an issue.
- Issues of the same subject still sit next to each other ([issue-groups.ts](../../apps/web/src/modules/issues/issue-groups.ts)), but each card repeats the subject.
- The issue detail page ([issue-detail-view.tsx](../../apps/web/src/modules/issues/components/issue-detail-view.tsx)) keeps the old layout: a `dl` with plain text for the description and the subject, so it doesn't use `RichText` or `SubjectContent`.

## Acceptance Criteria

- [x] The item of analyses/:id/issues and analyses/:id/metrics -> the title when hover mustn't underline text
- [x] The status picker of issue -> move to left, before severity
- [x] The item when selected (check the box) -> don't change background + highlight border
- [x] The status picker of issue has no border

## Solutions

- [x] [issue-card.tsx](../../apps/web/src/modules/issues/components/issue-card.tsx) and [metric-result-card.tsx](../../apps/web/src/modules/metrics/components/metric-result-card.tsx): the title link drops `hover:underline` (it keeps its focus ring), and a checked card keeps its border and background (only the hover border remains).
- [x] [issue-card.tsx](../../apps/web/src/modules/issues/components/issue-card.tsx): the footer starts with the status select, then the severity badge.
- [x] [issue-subject-status-select.tsx](../../apps/web/src/modules/issues/components/issue-subject-status-select.tsx): new `isBorderless` prop, used by the card. The trigger has no border nor shadow, fits its text, gets a muted background on hover and lines its text up with the content. The detail page keeps the bordered select.
