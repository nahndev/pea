# Rename Log Sources into Resources

## Currently

- The entity that tells a job how to load a log file is called **Log source** everywhere, from the database to the UI.
- Database ([schema.prisma](../../apps/api/prisma/schema.prisma)):
  - model `LogSource` → table `log_sources` (`id`, `name`, `type`, `file_pattern`, `date_format`, `time_format`);
  - `AnalysisTask.logSourceId` → column `log_source_id` with an index and an `onDelete: Restrict` relation;
  - created by the migration `add_log_sources_and_jobs`.
- API (`apps/api/src`, 20 files, ~160 hits):
  - module [log-sources/](../../apps/api/src/modules/log-sources/): `LogSourcesController`, `LogSourcesService` (`verify`, `toSummary`, `resolvePath`), `LogSourcesRepository`, `log-sources.types.ts`, `log-file-path.ts`, DTOs `create-log-source.dto.ts`, `update-log-source.dto.ts`, `list-log-sources-query.dto.ts`;
  - routes `/rest/log-sources`, `/rest/log-sources/:id`;
  - used by the `jobs` and `job-histories` modules ([analysis-task.dto.ts](../../apps/api/src/modules/jobs/dto/analysis-task.dto.ts) takes `logSourceId`, [job-runner.service.ts](../../apps/api/src/modules/job-histories/job-runner.service.ts)).
- Shared packages (8 files, ~19 hits):
  - [log-source.constants.ts](../../packages/constants/src/log-source.constants.ts): `LogSourceType`, `LogSourcePlaceholder`; sort fields `LogSourceSortField`;
  - [log-source.types.ts](../../packages/types/src/log-source.types.ts): `LogSourceSummary`, `LogSourceView`; `logSource` field of the job task types in [job.types.ts](../../packages/types/src/job.types.ts);
  - error codes `LOG_SOURCE_NOT_FOUND`, `LOG_SOURCE_ALREADY_EXISTS`, `LOG_SOURCE_IN_USE`;
  - permission `manager:log-source` (stored as a string in `groups.permissions`).
- Web (`apps/web/src`, 29 files, ~190 hits):
  - routes [app/log-sources/](../../apps/web/src/app/log-sources/) (`/log-sources`, `/log-sources/new`, `/log-sources/[id]`);
  - module [modules/log-sources/](../../apps/web/src/modules/log-sources/) (list, form, detail, delete section, `LogSourceSelect`, `LogSourceTypeSelect`, schemas, service, hooks), used by the jobs module;
  - "Log sources" sidebar menu (section "Sources"), query key `['log-sources']`, `SortTable.LOG_SOURCES` is the key of a stored ordering cookie (`pea-ordering-log-sources`);
  - UI labels ("Add log source", "No log source yet", "Select a log source", breadcrumbs, error messages, permission descriptions…).
- Docs and tickets: [users.md](../../docs/users.md) and older tickets in `changelogs/0.4.0/` mention log sources.
- `resource` is only used today in the generic `FORBIDDEN` / `NOT_FOUND` messages ("…this resource").

## Acceptance Criteria

- [x] Rename from `log-sources` to `resources`
- [x] Rename all functions names, class names, variable names, ...

## Solutions

- [x] Case-preserving rename `log-source(s)/log_source(s)/LogSource(s)/logSource(s)/LOG_SOURCE(S)/Log source(s)` → `resource(s)/Resource(s)/RESOURCE(S)` in the api, web, shared packages, `docs/`, `README.md`, `DEPLOY.md`; files/folders moved with `git mv`. `log-file-path.ts` keeps its name; applied migrations and older tickets are left as history.
- [x] Migration `rename_log_source_to_resource` renames `log_sources` → `resources` and `analysis_tasks.log_source_id` → `resource_id` (with their key, index and foreign key) so data is kept, and rewrites the stored `manager:log-source` permission to `manager:resource`.
- [x] Breaking: routes `/rest/resources`, `/resources`, the job task field `resourceId` / `resource` (was `logSourceId` / `logSource`), error codes `RESOURCE_*`, permission `manager:resource`; the saved list ordering resets (cookie `pea-ordering-resources`).
