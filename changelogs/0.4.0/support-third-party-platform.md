# Support third-party platform (Jira)

## Currently

- The app has no link to any outside platform: nothing in [schema.prisma](../../apps/api/prisma/schema.prisma) stores a platform, its URL or credentials, and no API module or web module talks to an outside service.
- Issues leave the app only by hand:
  - Issue detail ([issue-detail-view.tsx](../../apps/web/src/modules/issues/components/issue-detail-view.tsx)): `Copy as title` and `Copy details`.
  - Issues list ([issue-export-dialog.tsx](../../apps/web/src/modules/issues/components/issue-export-dialog.tsx)): the checked issues, with the picked fields, go to the clipboard (Markdown) or a CSV file ([issue-export.ts](../../apps/web/src/modules/issues/issue-export.ts)).
  - To track an issue in Jira, a user copies it and creates the ticket in Jira themselves; nothing links the issue back to the ticket.
- Issue state lives on `IssueSubject.status` (`TO_REVIEW`, …), one per `rule` + `subject`; an `Issue` row is one occurrence in an analysis. There is no field for an outside ticket key or URL.
- The only secret stored today is `User.passwordHash` (one-way scrypt). No field is encrypted for reuse (e.g. an API token), and the API env ([env.schema.ts](../../packages/config/src/env.schema.ts)) has no encryption key.
- Sidebar ([navigation.constants.ts](../../apps/web/src/shared/lib/navigation.constants.ts)) sections: `Sources`, `Analysis`, `Automation`, `Access`; no menu for integrations or settings.
- No `Permission` ([permission.constants.ts](../../packages/constants/src/permission.constants.ts)) covers platforms.
- Wanted: a generic "third-party platform" feature, with Jira as the first (and for now only) platform, so more platforms can be added later.

## Acceptance Criteria

- [x] Add new menu `Third-party platform` and sub-menu `Jira` allow config jira connection with `projects`, `issuetype`, `labels`
- [x] Config include `email` + `API token` and active features `issue:create`
- [x] Export issue feature add new button `Export to Jira` allow export Jira

## Solutions

- [x] DB ([schema.prisma](../../apps/api/prisma/schema.prisma), migration `add_platforms`):
  - `platforms`: one row per `type` (`PlatformType.JIRA`) with `url`, `email`, encrypted `api_token`, `is_active`, `features` and `settings` (Jira `projectKey`, `issueType`, `labels`)
  - `issue_subject_links`: the Jira key/URL per issue subject (unique per platform), so the same rule + subject is exported once across analyses
- [x] `@tomato/constants`: `PlatformType`, `PlatformFeature` (`issue:create`), `Permission.MANAGER_PLATFORM`, `PLATFORM_*` / `SECRET_KEY_MISSING` error codes
- [x] API token: AES-256-GCM with the new optional env `SECRET_KEY` ([secret.ts](../../apps/api/src/common/crypto/secret.ts)); write-only (`hasApiToken`), kept when left empty only while the URL and email stay the same
- [x] API [platforms module](../../apps/api/src/modules/platforms/):
  - `GET /rest/platforms`, `GET|PUT /rest/platforms/jira`, `POST /rest/platforms/jira/connections` (test + list projects with issue types)
  - `POST /rest/platforms/jira/issues` (`repo:analysis`, 10 issues per request): Markdown description converted to Jira wiki markup, existing links returned instead of new issues
  - [jira.client.ts](../../apps/api/src/modules/platforms/jira.client.ts): Jira Cloud REST v2, basic auth, 15 s timeout, errors mapped to `PLATFORM_*` codes
- [x] Web:
  - sidebar menu `Third-party platform` (section `Integrations`) with sub-menu `Jira` (`/platforms/jira`, shadcn `SidebarMenuSub`): active switch, URL, email, API token, `Test connection`, project / issue type selects, labels, features
  - export dialog: `Export to Jira` when Jira is active with `issue:create` and the user has `repo:analysis`; sends batches of 10 with progress, then lists the created / existing keys
  - Jira keys under the status in the issues list and as `Tickets` on the issue page
- [x] Docs: [platforms.md](../../docs/platforms.md), [users.md](../../docs/users.md), [DEPLOY.md](../../DEPLOY.md) (`SECRET_KEY`)
