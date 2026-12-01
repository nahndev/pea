# Save issue selection to local storage

## Currently

- The issues page ([issue-list-view.tsx](../../apps/web/src/modules/issues/components/issue-list-view.tsx)) keeps the checked issues in React state (`useState<Map<string, IssueView>>`), used by the `Selected issues` option of [issue-export-dialog.tsx](../../apps/web/src/modules/issues/components/issue-export-dialog.tsx).
- The selection survives page and filter changes (client navigation), but is lost when:
  - the page is reloaded
  - the user opens an issue in a new tab, or leaves the issues page and comes back
  - the user switches to another analysis and back
- So picking issues across several pages for one export has to be done in a single sitting.
- The selection stores whole `IssueView` snapshots, not only ids, so the export works without refetching; a saved snapshot can go stale (e.g. its status changed since).
- Browser storage is only used for the theme so far ([use-dark-mode.ts](../../apps/web/src/shared/hooks/use-dark-mode.ts), [theme.constants.ts](../../apps/web/src/shared/lib/theme.constants.ts)); the table ordering is saved in a cookie ([sort-cache.ts](../../apps/web/src/shared/lib/sort-cache.ts)).

## Acceptance Criteria

- [x] Saving issues selected, allow saving with reload
- [x] Each analysis keeps its own selection
- [x] `Clear selection` also clears the saved one

## Solutions

- [x] [use-issue-selection.ts](../../apps/web/src/modules/issues/hooks/use-issue-selection.ts): `useSyncExternalStore` over `localStorage` key `pea-issue-selection:<analysisId>` (empty on the server, so no hydration mismatch)
- [x] Saves the `IssueView` copies so `Selected issues` still exports without refetching; copies are refreshed whenever the issue shows up in a loaded page
- [x] Other tabs stay in sync through the `storage` event; when storage is unavailable or full, the selection still works in memory
- [x] Pure parse/serialize/refresh helpers in [issue-selection.ts](../../apps/web/src/modules/issues/issue-selection.ts), with unit tests
