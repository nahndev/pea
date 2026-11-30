# Improve UI of main screen

## Currently

- Mockups: [design-menu.svg](design-menu.svg) (sidebar), [design-content.svg](design-content.svg) (page content, Jobs as the example).

- The main screen `/` has no content of its own: [page.tsx](../../apps/web/src/app/page.tsx) redirects to `/repos`, so the first thing a user sees after login is the repository table.
- Shell ([layout.tsx](../../apps/web/src/app/layout.tsx)): `AppHeader` on top, then one centered `main` (`max-w-6xl`, `px-4 py-8`) for every page.
- Header ([app-header.tsx](../../apps/web/src/shared/components/app-header.tsx)):
  - Up to 10 flat text links in one row (Repositories, Rules, Conditions, Metrics, Databases, Chart, Log sources, Jobs, Users, Groups); each is hidden without its permission.
  - No grouping (repository work, analysis settings, automation, administration all side by side), no active state for the current page, no icons.
  - No small-screen menu: the row is `h-14` with `gap-6` and does not wrap or collapse.
- Repositories page ([repos/page.tsx](../../apps/web/src/app/repos/page.tsx), [repo-list-view.tsx](../../apps/web/src/modules/repos/components/repo-list-view.tsx)):
  - `PageHeader` "Repositories, most recently analysed first." with a `Create repository` button (`repo:analysis`).
  - Search form, then a table of name, analysis count and latest analysis, with pagination.
  - No overview: nothing shows recent analyses, their status or failed gates, open issues, or jobs at a glance; every detail is one or two clicks into a repo.
- Users without `repo:view` are still redirected to `/repos` and get a forbidden state instead of a page they can use.

## Acceptance Criteria

- [x] A left sidebar replaces the top header, as in [design-menu.svg](design-menu.svg):
  - [x] `Pea` logo and a collapse button; on small screens it opens as a slide-over.
  - [x] Items with icons, grouped into **Sources** (Repositories, Databases, Log sources), **Analysis** (Rules, Conditions, Metrics, Chart), **Automation** (Jobs) and **Access** (Users, Groups); items and empty groups are hidden without their permission.
  - [x] The current page is highlighted; Jobs shows the number of active jobs (hidden at 0).
  - [x] Footer: dark mode toggle and the user (initials, name, group) with sign out.
- [x] `/` opens the first menu page the user may see; without any, a "No access" state instead of a forbidden `/repos`.
- [x] List pages, as in [design-content.svg](design-content.svg): the menu section above the title and an add button with a plus icon.
- [x] Jobs: a warning banner says scheduling is not active yet; the schedule shows its cron and plain words (e.g. "Every day at 01:00"); the status badge has a dot.

## Solutions

- [x] One menu config `NAV_SECTIONS` ([navigation.constants.ts](../../apps/web/src/shared/lib/navigation.constants.ts)) feeds the menu, the section label of `PageHeader` (`eyebrow`) and the `/` redirect.
- [x] `Alert` gets a `warning` variant on the `warning-*` tokens; `StatusBadge` gets `hasDot`.
- [x] `describeCron` covers daily, weekday ranges, single weekday, monthly, hourly and every-N-minutes schedules, and shows nothing for the rest (no new dependency).
- [x] shadcn `sidebar`, `sheet`, `tooltip`, `separator`, `avatar` and `useIsMobile` written into `@tomato/ui` (the registry was not reachable) and mapped onto the theme tokens (`card`, `inset`, `primary-soft`, `focus-ring`) instead of `sidebar-*`. `AppShell` replaces `AppHeader`: collapsible to icons (state in the `sidebar_state` cookie, read by the layout), slide-over below `md`, no sidebar on `/login`.
