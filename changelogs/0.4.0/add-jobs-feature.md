# Add jobs feature

## Currently

- Nothing runs on a schedule or in the background: no `Job` model in [schema.prisma](../../apps/api/prisma/schema.prisma), no `@nestjs/schedule`, cron or queue library in [apps/api/package.json](../../apps/api/package.json), and no `Jobs` menu in [app-header.tsx](../../apps/web/src/shared/components/app-header.tsx).
- Every analysis is started by hand from a request:
  - `POST /rest/analyses` ([analyses.controller.ts](../../apps/api/src/modules/analyses/analyses.controller.ts)) and `POST /rest/analysis-bulk` (up to `MAX_BULK_ANALYSES`, [analysis-bulk.controller.ts](../../apps/api/src/modules/analyses/analysis-bulk.controller.ts)) with an uploaded log, or a `databaseId` for `DATABASE`;
  - `AnalysisEvent.CREATED` then triggers [analysis-result.listener.ts](../../apps/api/src/modules/analysis-result/analysis-result.listener.ts) in-process (`@nestjs/event-emitter`); the run is not persisted, so there is no status, retry nor history beyond the `AnalysisResult` rows.
- The only automation is [analyze-daily-logs.sh](../../scripts/analyze-daily-logs.sh): an external shell script (run by an outside cron) that posts today's Leaneo logs (`slow_api`, `exceptions`, `frontend_performance`) to `/rest/analysis-bulk` with `addOn=leaneo`.
  - It still sends `analyses[i][branch]` / `BRANCH`, broken since the [branch → repo rename](rename-branch-into-repo.md).
  - It calls the API without a session cookie, so it fails since [users and permissions](implement-user-and-permission.md) (`REPO_ANALYSIS` required).
- `DATABASE` analyses read live `pg_stat_statements` and diff against the previous snapshot (`DatabaseQueryStats`), so their value depends on someone running them regularly.
- No permission covers jobs in `Permission` ([@tomato/constants](../../packages/constants/src/)).

## What is features

- [ ] This feature is automatic job with schedule of `nestjs`
- [x] Jobs include `task`
- [x] Task include `analysis-job`
- [x] The `analysis-job` include `source`
- [x] The `source` include `api`(don't support now) and `source-file`
- [x] The `source-file` include description of `file` include `filePattern` with `date`, `time` placeholder (same monolog config by yaml on Symfony)

## Acceptance Criteria

- [x] Add new menus:
  - [x] The `source` (suggest better name) is `How to load file?`, current only local files (can expand for api, ssh, scp, ...)
  - [x] The `jobs` is list of job, current it only support `analysis-job`
- [x] Create CRUD (new module base on type) for `source` include `filePattern` record
- [x] Create CRUD (new module base on type) for `jobs` include `source`, `cronExpression`, ....

## Workflow

1. Design database, await approve
2. Implement CRUD
3. Don't implement schedule for `job`, it will handler later

## Solutions

- [x] Renamed `source` → **log source**: table `log_sources` (`name`, `type` = `LOCAL_FILE`, `file_pattern`, `date_format` = `Y-m-d`, `time_format` = `H-i-s`). `file_pattern` is absolute or relative (to a base directory set with the scheduler), without `..` segments. `{date}` / `{time}` use PHP date tokens, so a Symfony Monolog `rotating_file` handler maps as is, e.g. `%kernel.logs_dir%/frontend_performance/%kernel.environment%.log` → `<logs_dir>/frontend_performance/prod-{date}.log`.
- [x] Jobs: `jobs` (`name`, `cron_expression`, `is_active`) → `job_tasks` (`type` = `ANALYSIS`, `name`, `position`) → `analysis_tasks` (`log_source_id` Restrict, `repo_id` Cascade, `schema` without `DATABASE`, `add_on`, `title` with `{date}` / `{time}`). One job holds up to `MAX_JOB_TASKS` analyses, so one job replaces `analyze-daily-logs.sh`.
- [x] API `/rest/log-sources` and `/rest/jobs` CRUD. The cron is checked with the `cron` package; tasks pick an existing log source and repo (`repoId`) and verify the add-on. A PATCH with `tasks` replaces them all. New error codes `LOG_SOURCE_*`, `JOB_*`.
- [x] Permissions `manager:log-source` and `manager:job` (which also lists log sources and repos for its pickers), granted to `Administrators` by `pnpm seed`. See [docs/users.md](../../docs/users.md).
- [x] Web: **Log sources** and **Jobs** menus with list, add and edit pages; a job edits its analyses as a list (add, move, remove), picking the log source and repo from selects. A log source used by a job cannot be deleted.
- [ ] Out of scope, for the scheduler ticket: running jobs with `@nestjs/schedule`, resolving `{date}` / `{time}` and the base directory of relative paths, limiting absolute paths to an allowed root, and removing `analyze-daily-logs.sh`.
