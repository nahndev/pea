# Trigger job via API

## Currently

- Follow-up of [handle-behaviors-for-jobs.md](handle-behaviors-for-jobs.md): jobs run on their cron (`@nestjs/schedule`) or with **Run now** in the web.
- Run now is `POST /rest/job-histories` with `{ jobId }` ([job-histories.controller.ts](../../apps/api/src/modules/job-histories/job-histories.controller.ts)):
  - returns `202` with the `RUNNING` job history; the run goes on in the background;
  - `409 JOB_ALREADY_RUNNING` while the job runs, `404 JOB_NOT_FOUND`;
  - stored with `trigger` = `MANUAL` and `params.triggeredBy` = the signed-in user.
- Only a browser session can call it:
  - the global [AuthGuard](../../apps/api/src/modules/auth/auth.guard.ts) (`APP_GUARD`) reads only the `pea_session` cookie (`SESSION_COOKIE`), set by `POST /rest/auth/login` and valid 7 days (`SESSION_TTL_MS`);
  - the route needs `manager:job`, which also allows creating, editing and deleting any job;
  - no API key, token or service account; a user is a `name` / `username` / password in a group ([docs/users.md](../../docs/users.md)).
- So an outside caller (CI pipeline, deploy hook, server cron, another app) cannot start a job, e.g. right after logs are rotated or a release is deployed. It would have to log in with a user password and keep the cookie, the reason [analyze-daily-logs.sh](handle-behaviors-for-jobs.md) broke and was removed.
- `JobTrigger` ([@tomato/constants](../../packages/constants/src/job.constants.ts)) has only `SCHEDULE` and `MANUAL`; the history cannot tell an outside call from a click.
- The run date of `{date}` / `{time}` is always the time of the call (`runAt = new Date()`); a caller cannot run a job for another date (e.g. re-run yesterday's logs).
- A caller can only poll `GET /rest/job-histories/:id` (session too) to know when the run ends; no callback.

## Acceptance Criteria

- [x] On page `/jobs`, every item add button `run`
- [x] When click button, call endpoint to trigger `job`
- [x] Navigate to detail page

## Solutions

- [x] Jobs list ([job-list-view.tsx](../../apps/web/src/modules/jobs/components/job-list-view.tsx)): a last column with a small **Run** button per job, active or paused.
- [x] Reuses `RunJobButton` (`job-histories` module) with `isCompact`: calls `POST /rest/job-histories` `{ jobId }`, then opens `/job-histories/<id>`, the run detail page that refreshes while the run goes on. An error (e.g. `JOB_ALREADY_RUNNING`) shows under the button of that row.
- [x] No API change. Out of scope: calls without a browser session (API token), a `JobTrigger` for outside calls, a chosen run date, callbacks.
