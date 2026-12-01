# Add offset params to manual and cron job runs

## Currently

- A job ([schema.prisma](../../apps/api/prisma/schema.prisma) `Job`) has a `cronExpression` and `isActive`, and up to `MAX_JOB_TASKS` analysis tasks (`AnalysisTask`: `resourceId`, `repoId`, `schema`, `addOn`, `title`). It has no setting for which date it analyses.
- A job starts in one of two ways, both through `JobHistoriesService.start(jobId, trigger, user, runAt = new Date())` ([job-histories.service.ts](../../apps/api/src/modules/job-histories/job-histories.service.ts)):
  - **Cron** (`JobTrigger.SCHEDULE`): [job-scheduler.service.ts](../../apps/api/src/modules/job-histories/job-scheduler.service.ts) creates one `CronJob` per active job and calls `start(id, SCHEDULE, null)`, so `runAt` is the time the schedule fires.
  - **Manual** (`JobTrigger.MANUAL`): the **Run** button ([run-job-button.tsx](../../apps/web/src/modules/job-histories/components/run-job-button.tsx), on the jobs list and job detail page) calls `POST /rest/job-histories` with only `{ jobId }` ([CreateJobHistoryDto](../../apps/api/src/modules/job-histories/dto/create-job-history.dto.ts)), so `runAt` is the time of the click.
- `runAt` is the only date of a run. [JobRunnerService](../../apps/api/src/modules/job-histories/job-runner.service.ts) passes it to:
  - `ResourcesService.resolvePath(resource, runAt)`, which fills `{date}` / `{time}` in the resource `filePattern` using its `dateFormat` / `timeFormat` (PHP tokens, [log-file-path.ts](../../apps/api/src/modules/resources/log-file-path.ts));
  - `resolvePlaceholders(title, resource, runAt)` for the analysis title.
- It is stored as `params.runAt` in the job history (`JobHistoryParams`: `cronExpression`, `runAt`, `triggeredBy`, [job.types.ts](../../packages/types/src/job.types.ts)) and written to the first log line ("{date}/{time} from …").
- Dates use the API time zone (`TZ`, default `UTC`, [DEPLOY.md](../../DEPLOY.md)), for both the cron hours and `{date}` / `{time}`.
- So a run always reads the log of the current day or time. This does not fit a daily Monolog `rotating_file` log (`prod-{date}.log`):
  - Today's file is still being written when the job runs, so it only holds part of the day.
  - To analyse a full day, the job has to run just after midnight and read **yesterday's** file. No setting allows that (e.g. an offset of `-1 day`).
  - A cron running every hour cannot read the previous hour's file either.
  - A manual run cannot read an older file, e.g. to re-run a failed day or fill in the days before the job existed. The [trigger-job-via-api](trigger-job-via-api.md) ticket already lists "a chosen run date" as out of scope.
- Web: the job form ([job-form.tsx](../../apps/web/src/modules/jobs/components/job-form.tsx)) edits name, cron, active and tasks. **Run** opens `/job-histories/<id>` straight away and asks for no params. The run detail page shows `params.runAt`.

## Currently

- The job default using cronExpression
- The job alway using date, time with now

## Acceptance Criteria

- [x] The job, split cronExpression into new table
- [x] The job support `manual` or `cron`
- [x] With `manual`, only run when click on UI

- [x] With job add `offset` for `date` (default days) and `time` (default hours)
- [x] When run a jobs -> `date` and `time` will is `now` + `offset`
- [x] Allow run manual in day `20` but can analysis logs files of day `18`, ....

## Solutions

- [x] Create `JobCronTrigger` and `JobManualTrigger`
  - No trigger type on the job: a job has any number of `JobCronTrigger` (`job_cron_triggers`: `cron_expression`, `is_active`, unique per job). `is_active` moved from `jobs` to each cron trigger; the scheduler adds one cron per active one (`job:<jobId>:<index>`).
  - `JobManualTrigger` was dropped (migration `remove_job_manual_trigger`): every job can always be run with Run, so a job without schedule is a manual job.
  - A scheduled run stores the cron expression that fired it in `params.cronExpression` (`null` for Run).
- [x] Add `offsetDay` and `offsetTime` for `Job`
  - `offset_day` (days, ±`MAX_JOB_OFFSET_DAYS` 365) and `offset_time` (hours, ±`MAX_JOB_OFFSET_HOURS` 23), default 0.
  - A run fills `{date}` / `{time}` with `runAt` + offsets (`toLogTime`: days on the calendar of `TZ`, then hours). The history keeps `runAt`, `logAt`, `offsetDay`, `offsetTime`; the run page shows the log date with its offset.
- [x] API: jobs take `cronTriggers: [{ cronExpression, isActive? }]` (0 to `MAX_JOB_CRON_TRIGGERS` 10, a duplicated cron: `400 JOB_CRON_TRIGGER_DUPLICATED`), `offsetDay`, `offsetTime`; `cronExpression` / `isActive` are gone from the job.
- [x] Migration `add_job_triggers_and_offsets`: each existing job keeps its cron and active state as a cron trigger.
- [x] Web: the job form edits the schedules (each with its own Active switch, add/remove) and the log date offset in days and hours. The jobs list shows every schedule (paused ones struck through) and a status `Scheduled` / `Manual`; Run is on every job; the menu badge counts jobs with an active schedule.
- [ ] Out of scope: picking an offset or a date when clicking Run (the job offsets apply).
