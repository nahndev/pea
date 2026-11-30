# Merge the Job history menu into the Jobs menu

## Currently

- The sidebar **Automation** section has two menus for jobs ([navigation.constants.ts](../../apps/web/src/shared/lib/navigation.constants.ts)), both behind `manager:job`:
  - **Jobs** `/jobs` (`ClockIcon`, with the badge of active jobs, [app-sidebar.tsx](../../apps/web/src/shared/components/app-sidebar.tsx) `NAV_BADGES`);
  - **Job history** `/job-histories` (`HistoryIcon`), added by [handle-behaviors-for-jobs.md](handle-behaviors-for-jobs.md).
- Pages of the two menus:
  - `/jobs` list (with a **Run** button per row), `/jobs/new`, `/jobs/[id]` (form, **Run now**, the runs of this job via `JobHistories` with `jobId`, delete);
  - `/job-histories` list of every run of every job (`JobHistories`, page `?page=` / `?status=`), `/job-histories/[id]` run detail (params, tasks, errors, logs); each with its own `layout.tsx` checking `manager:job`.
- Runs are reached from three places with different URLs: the Job history menu, the runs on a job page, and **Run now** / **Run** ([run-job-button.tsx](../../apps/web/src/modules/job-histories/components/run-job-button.tsx)) which opens `/job-histories/<id>`.
- The run detail breadcrumbs start at **Job history** (`/job-histories`), then the job ([job-history-detail-view.tsx](../../apps/web/src/modules/job-histories/components/job-history-detail-view.tsx)); the page eyebrow uses `navSectionOf('/job-histories')`.
- Other hard-coded `/job-histories/...` links: rows of [job-histories.tsx](../../apps/web/src/modules/job-histories/components/job-histories.tsx).
- Sections inside one menu already exist elsewhere as tabs: `Tabs` from `@tomato/ui` in [analysis-header.tsx](../../apps/web/src/modules/analyses/components/analysis-header.tsx) (Issues / Metrics), [SchemaTabs](../../apps/web/src/shared/components/schema-tabs.tsx) on `/metrics` and repos.
- The API route is `/rest/job-histories`; it is not tied to the web URLs.

## Acceptance Criteria

- [x] Under list `jobs` add list of `job-histories`
- [x] Include search bar filter by `jobs`, `status` or time range
- [x] The **Job history** menu is removed; a run opens under the **Jobs** menu.

## Solutions

- [x] `/jobs`: a **Runs** section under the jobs list ([job-runs-section.tsx](../../apps/web/src/modules/jobs/components/job-runs-section.tsx)): `JobHistoryFilters` (job, status, from / to day) above `JobHistories`, paginated. Filters live in the URL (`jobId`, `status`, `from`, `to`, `page` next to the jobs `ordering`); sorting the jobs keeps them, a filter change goes back to page 1.
- [x] Time range: days in the browser time zone, both inclusive; the web sends ISO bounds (`from` = start of the day, `to` = start of the next day) to `GET /rest/job-histories?from=&to=` (new, `startedAt >= from` and `< to`).
- [x] Run detail moved from `/job-histories/[id]` to `/jobs/histories/[id]` (`jobHistoryHref`), so the **Jobs** menu stays active; breadcrumbs Jobs → job → run. **Run** / **Run now** and the list rows open it.
- [x] Removed the `/job-histories` pages and the **Job history** menu item; a job page keeps its own runs.
