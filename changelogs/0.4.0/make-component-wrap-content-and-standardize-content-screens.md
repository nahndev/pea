# Make a component wrap the content and standardize all content screens

## Currently

- Every screen renders inside the same `div` in [app-shell.tsx](../../apps/web/src/shared/components/app-shell.tsx): `mx-auto max-w-6xl flex-col gap-6 px-4 py-8 md:px-10`. There is no page component; each screen builds its own layout under it.
- Width and height are switched from inside the screen with CSS `:has()` markers, not set by the screen's wrapper:
  - `data-wide` (10% wider, `max-w-[79.2rem]`): set by [issue-list-view.tsx](../../apps/web/src/modules/issues/components/issue-list-view.tsx), [metrics-view.tsx](../../apps/web/src/modules/metrics/components/metrics-view.tsx), [metric-trends-view.tsx](../../apps/web/src/modules/metrics/components/metric-trends-view.tsx).
  - `data-full-height` (fills the screen on `lg`, only inner areas scroll): only the issues list.
  - A screen whose loading or error state doesn't set the marker jumps in width once its data arrives.
- Detail and form screens cap their own width, each in its view, with different values:
  - `max-w-2xl`: resource, group, user, profile detail and create views, condition create form, repo create form, Jira settings, issue detail, metric settings.
  - `max-w-5xl`: job history detail.
  - The skeleton of each repeats the same `max-w-*` by hand.
- The header is built 2 ways:
  - In the `page.tsx` (e.g. [rules/page.tsx](../../apps/web/src/app/rules/page.tsx)): a `flex flex-wrap items-end justify-between gap-4` row with [page-header.tsx](../../apps/web/src/shared/components/page-header.tsx) (eyebrow, title, description) and an action button, then tabs and the list. 32 files use `PageHeader`.
  - In a module component: the analysis screens use [AnalysisHeader](../../apps/web/src/modules/analyses/components/analysis-header.tsx) from [analyses/[id]/layout.tsx](../../apps/web/src/app/analyses/[id]/layout.tsx) (breadcrumbs, title, meta, Re-analyse, tabs).
- The vertical gap between header, tabs and content comes from the shell's `gap-6`, so a screen that wraps its content in a fragment vs a `div` gets different spacing.
- The login screen skips the shell and uses its own `max-w-sm` wrapper ([login-view.tsx](../../apps/web/src/modules/auth/components/login-view.tsx)).

## Acceptance Criteria

- [x] Make component wrap all content for all screen (without sidebar, nav, ....)
- [x] Define this component same with of /analysis/:id/issues

## Solutions

- [x] [page-container.tsx](../../apps/web/src/shared/components/page-container.tsx): `PageContainer` holds the content of a screen: `max-w-[79.2rem]` (the issues page width), padding, the `gap-6` between sections, and the `data-full-height` opt-in.
- [x] [app-shell.tsx](../../apps/web/src/shared/components/app-shell.tsx) renders every screen through it, beside the sidebar, and the login screen too. Screens don't add it themselves, so none can miss it.
- [x] `data-wide` is gone: every screen now has that width, so the issues and metrics views drop the marker, and their width no longer jumps between loading and loaded.
- [x] Detail and form screens drop their own `max-w-2xl` / `max-w-3xl` / `max-w-5xl` cap (and the same cap on their skeleton): they fill the container width, aligned with the header, in place of sitting narrow on its left. Small widths that aren't page caps (search box, select menus, login) stay.
