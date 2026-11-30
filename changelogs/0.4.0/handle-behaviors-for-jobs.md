# Handle behaviors for jobs

## Currently

- Follow-up of [add-jobs-feature.md](add-jobs-feature.md): jobs and log sources have CRUD only; running them was left out of scope ("Don't implement schedule for `job`, it will handler later").
- Data saved but never used ([schema.prisma](../../apps/api/prisma/schema.prisma)):
  - `jobs`: `cron_expression` (only validated with the `cron` package), `is_active`.
  - `job_tasks` → `analysis_tasks`: `log_source_id`, `repo_id`, `schema`, `add_on`, `title` with `{date}` / `{time}`.
  - `log_sources`: `file_pattern` (absolute, or relative to a base directory not defined yet), `date_format` / `time_format` (PHP tokens).
- Nothing runs on a schedule:
  - No `@nestjs/schedule` or queue in [apps/api/package.json](../../apps/api/package.json); [JobsModule](../../apps/api/src/modules/jobs/jobs.module.ts) has only the controller, service and repository.
  - `is_active` only drives the **Active** / **Paused** badge and the sidebar count of active jobs.
  - The Jobs page shows a warning: "Scheduling is not active yet; jobs are only saved for now." ([jobs/page.tsx](../../apps/web/src/app/jobs/page.tsx)).
- No run history: no table for a job run, its status, start/end time, error or the analyses it created; no "Run now" action.
- Analyses are created only from a request with uploaded files: `AnalysesService.createMany` ([analyses.service.ts](../../apps/api/src/modules/analyses/analyses.service.ts)) takes `Express.Multer.File[]` from `POST /rest/analysis-bulk`, not a file path on the server.
- Open points listed in the previous ticket:
  - Resolve `{date}` / `{time}` in `file_pattern` and `title` from the log source formats.
  - Base directory of relative paths (candidate: the shared [storage/](../../storage) folder, see [create-shared-folder-for-docker-and-local-machine.md](create-shared-folder-for-docker-and-local-machine.md)).
  - Limit absolute paths to an allowed root.
  - Remove [analyze-daily-logs.sh](../../scripts/analyze-daily-logs.sh) (still sends `BRANCH` and has no session, so it is broken anyway).

## Acceptance Criteria

- [x] Using `@nestjs/schedule` setup to run `jobs`
- [x] Add new `JobHistories` component, display list all `JobHistory` run.
- [x] Every `JobHistory` include detail for running (`logging`, `params`, `details`, `errors`, ....)

## Solutions

- [x] Scheduler: `@nestjs/schedule` (`SchedulerRegistry`, one cron `job:<id>` per active job, server time zone). Jobs emit `JobEvent.SAVED` / `DELETED`, so a create, edit, pause or delete reschedules at once; all active jobs are scheduled at startup. One run per job at a time (`JOB_ALREADY_RUNNING`).
- [x] Run: tasks run one by one. `{date}` / `{time}` in `file_pattern` and `title` use the log source PHP formats (`formatPhpDate`). The file is read from the shared storage (`ShareStorageService`, absolute `SHARE_STORAGE_DIR`): relative patterns start there, absolute ones must stay inside it, symlinks resolved (`LOG_FILE_OUTSIDE_ROOT`, `LOG_FILE_NOT_FOUND`). Each task creates its analysis (`AnalysesService.createFromFile`, add-on applied) and runs it, so the history knows its result and issue count. A failed task does not stop the others.
- [x] History: table `job_histories` (`trigger` `SCHEDULE` / `MANUAL`, `status` `RUNNING` / `COMPLETED` / `PARTIAL` / `FAILED`, `task_count`, `started_at`, `finished_at`) with JSONB `params` (cron, run date, who ran it), `details` (per task: file, title, status, analysis, issues), `logs` and `errors` (error codes). Saved after each task; runs cut by a restart are failed with `JOB_INTERRUPTED` at startup. Removed with its job.
- [x] API `GET /rest/job-histories` (`jobId`, `status`, pagination), `GET /rest/job-histories/:id`, `POST /rest/job-histories` `{ jobId }` = run now (202). Permission `manager:job`.
- [x] Web: **Job history** menu (`JobHistories` list), run detail page (params, tasks with analysis links, errors, logs; polls while running), and on a job: **Run now** and its runs. The "Scheduling is not active yet" warning is removed.
- [x] `StorageService` renamed `UploadStorageService`; removed `scripts/analyze-daily-logs.sh`.
