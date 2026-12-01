# Third-party platforms

Issues can be sent to an outside platform. Jira (Cloud) is the only one for now; `PlatformType` and
`PlatformFeature` in `@tomato/constants` list the supported platforms and features.

## Jira setup

Menu **Third-party platform → Jira** (`/platforms/jira`, permission `manager:platform`):

| Field      | Notes                                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------------- |
| Active     | Off: no feature is offered, the settings are kept                                                             |
| Site URL   | `https://<site>.atlassian.net`, https only                                                                    |
| Email      | The Atlassian account used for every call                                                                     |
| API token  | From `id.atlassian.com` → Security → API tokens. Write-only, stored encrypted                                |
| Project    | Listed by **Test connection**                                                                                 |
| Issue type | The project's issue types, without sub-tasks                                                                  |
| Labels     | Added to every created issue; separated by commas or spaces (Jira labels have no spaces), at most 20          |
| Features   | `issue:create`: **Export to Jira** on the issues page                                                         |

- The token is encrypted (AES-256-GCM) with `SECRET_KEY` (API env, at least 32 characters). Without it, a token
  cannot be saved or used (`SECRET_KEY_MISSING`). Changing `SECRET_KEY` makes the saved token unreadable: enter it
  again.
- Leaving the token empty keeps the saved one, only while the URL and email stay the same, so it is never sent to
  another site (`PLATFORM_API_TOKEN_REQUIRED`).

## Export to Jira

Issues page → select issues → **Export** → **Export to Jira** (permission `repo:analysis`, shown only when Jira is
active with `issue:create`).

- One Jira issue per selected issue, in the saved project, issue type and labels.
- Summary: the issue title (`Copy as title`), on one line, cut to 255 characters.
- Description: the picked export fields except `Title`, in the `Copy details` layout, converted from Markdown to
  Jira wiki markup (`h2.`, `*bold*`, `{noformat}`); `[ ] { } |` are escaped outside code.
- The created key is saved per **issue subject** (`issue_subject_links`), so the same rule + subject is exported
  once, whatever the analysis: exporting it again returns the existing Jira issue (`(existing)`).
- The web sends `MAX_JIRA_EXPORT_ISSUES` (10) issues per request, one after the other. If a request fails, the
  issues created before it keep their link; exporting again skips them.
- The Jira keys show under the status in the issues list and as **Tickets** on the issue page.

## API

| Route                                | Permission                         | Does                                                       |
| ------------------------------------ | ---------------------------------- | ---------------------------------------------------------- |
| `GET /rest/platforms`                | `repo:view` or `manager:platform`  | Type, active and features of each saved platform           |
| `GET /rest/platforms/jira`           | `manager:platform`                 | Jira settings, `hasApiToken` instead of the token          |
| `PUT /rest/platforms/jira`           | `manager:platform`                 | Saves the settings; `apiToken` optional (see above)        |
| `POST /rest/platforms/jira/connections` | `manager:platform`              | Tests `url` / `email` / `apiToken`, returns the projects   |
| `POST /rest/platforms/jira/issues`   | `repo:analysis`                    | `{ issues: [{ issueId, summary, description }] }`, max 10  |

Jira errors: `401`/`403` → `422 PLATFORM_AUTH_FAILED`; other refusals → `502 PLATFORM_REQUEST_FAILED` (the Jira
body is logged); network errors and the 15 s timeout → `502 PLATFORM_UNREACHABLE`. Jira not saved or turned off:
`422 PLATFORM_NOT_CONFIGURED`; feature off: `422 PLATFORM_FEATURE_DISABLED`.
