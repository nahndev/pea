# Align toolbar and scroll of issues and metrics pages

## Currently

- The toolbar above the issues and metrics cards (select all, Export, count, sort) is a panel of its own: `rounded-lg border bg-card px-4 py-2.5 shadow-card` ([issue-list-view.tsx](../../apps/web/src/modules/issues/components/issue-list-view.tsx), [metrics-view.tsx](../../apps/web/src/modules/metrics/components/metrics-view.tsx)).
- The 2 pages scroll differently:
  - Issues fills the screen on `lg` (`data-full-height`): the page doesn't scroll, the list scrolls inside its own area, and a `useEffect` scrolls that area back to the top on each page, filter or sort change.
  - Metrics scrolls as a page, with a sticky filter sidebar of its own height.
- The full-height mode lives in [page-container.tsx](../../apps/web/src/shared/components/page-container.tsx) and [app-shell.tsx](../../apps/web/src/shared/components/app-shell.tsx) as `:has([data-full-height])` classes, used by the issues page only.

## Acceptance Criteria

- [x] The toolbar with export, sort... has no background, border nor shadow, on both pages.
- [x] The scroll area of issues is the same as metrics: the page scrolls, the filter sidebar stays in place.
- [x] The toolbar is not sticky.

## Solutions

- [x] Both toolbars drop `rounded-lg bg-card py-2.5 shadow-card`. They keep a transparent border and `px-4` so the select all checkbox lines up with the card checkboxes (1px border + 16px padding).
- [x] [issue-list-view.tsx](../../apps/web/src/modules/issues/components/issue-list-view.tsx) takes the metrics layout: `lg:sticky lg:top-4 lg:h-[calc(100svh-2rem)]` sidebar, no inner scroll area, no `data-full-height`, no scroll reset (Next scrolls the page up on navigation).
- [x] The full-height mode is removed from `PageContainer` and `AppShell`, as nothing uses it any more.
