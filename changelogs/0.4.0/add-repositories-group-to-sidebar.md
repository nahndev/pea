# Add repositories group to sidebar

## Currently

- Mockup: [design-menu.svg](design-menu.svg) (sidebar).

- Sidebar ([app-sidebar.tsx](../../apps/web/src/shared/components/app-sidebar.tsx)) renders only the static groups of `NAV_SECTIONS` ([navigation.constants.ts](../../apps/web/src/shared/lib/navigation.constants.ts)): **Sources**, **Analysis**, **Automation**, **Access**.
- Repositories are reachable only through **Sources → Repositories** (`/repos`, `repo:view`): open the list, search, then click a row to reach `/repos/<slug>` (redirects to the default schema page).
- Switching between repositories always goes back through the `/repos` table; the sidebar has no shortcut to a single repository and no highlight for the repository being viewed.
- Data already available in the `repos` module:
  - `useRepoOptions` ([use-repos.ts](../../apps/web/src/modules/repos/hooks/use-repos.ts)) lists up to `REPO_OPTIONS_LIMIT` (100) repos ordered by name; used by `RepoSelect`, not exported for the sidebar.
  - `reposService.list` supports `ordering` by `name`, `analysisCount`, `latestAnalysisAt`.
  - `repoSchemaHref` builds a repository's schema page link.
- Wanted: a new **Repositories** group at the top of the sidebar (above **Sources**) listing the repositories, each linking to its page.

## Acceptance Criteria

- [x] Add new group `repository` show list of repositories
- [x] The group is on top of the sidebar, above **Sources**, and only shown with `repo:view` and at least one repository.
- [x] Each repository links to its default schema page; the repository being viewed is highlighted, **Sources → Repositories** only on `/repos` itself.
- [x] A long list scrolls inside the group; the group is hidden when the sidebar is collapsed to icons.

## Solutions

- [x] `RepoNavGroup` ([repo-nav-group.tsx](../../apps/web/src/modules/repos/components/repo-nav-group.tsx)), exported from the `repos` module, reuses `useRepoOptions` (first 100 repositories by name) and shows skeletons while loading.
- [x] `AppSidebar` renders it before `NAV_SECTIONS` and passes `pathname` and the mobile close handler.
- [x] `useDeleteRepo` also refreshes `['repos', 'options']`, so a deleted repository leaves the sidebar.
