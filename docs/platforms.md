# Third-party platforms

Issues can be sent to an outside platform. Jira (Cloud) is the only one for now; `PlatformType` and
`PlatformFeature` in `@tomato/constants` list the supported platforms and features.

## Jira setup

Menu **Third-party platform → Jira** (`/platforms/jira`, permission `manager:platform`), in two blocks, **Setup**
(Active, connection, project) and **Features**. Every field saves on its own 800 ms after the last edit
(`AUTO_SAVE_DELAY_MS`, also on leaving the page); invalid fields keep the change back and show their error (only the
edited fields; Enter shows all). The status (`Saving…`, `Saved`) shows in the block last edited.

| Field      | Notes                                                                                                         |
| ---------- | ------------------------------------------------------------------------------------------------------------- |
| Active     | Off: no feature is offered, the settings are kept                                                             |
| Site URL   | `https://<site>.atlassian.net`, https only                                                                    |
| Email      | The Atlassian account used for every call                                                                     |
| API token  | From `id.atlassian.com` → Security → API tokens. Write-only, stored encrypted                                |
| Project    | Where issues are created; listed by **Test connection** (or the saved connection)                             |
| Features   | `issue:create`: **Export to Jira** on the issues page; ticking it shows the templates below                  |

- The token is encrypted (AES-256-GCM) with `SECRET_KEY` (API env, at least 32 characters). Without it, a token
  cannot be saved or used (`SECRET_KEY_MISSING`). Changing `SECRET_KEY` makes the saved token unreadable: enter it
  again.
- Leaving the token empty keeps the saved one, only while the URL and email stay the same, so it is never sent to
  another site (`PLATFORM_API_TOKEN_REQUIRED`).

## Jira templates

Under the `issue:create` feature, one tab per analysis schema (`API`, `Query`, `Bug`, `Frontend performance`, `N+1
query`) holds the Jira issue of that schema (`platform_templates`, one row per platform + schema), auto-saved like
the setup once edited; **Save template** saves an unedited default. A tab marked **Saved** has a template; a schema without one cannot be exported to Jira.

| Field       | Notes                                                                                     |
| ----------- | ----------------------------------------------------------------------------------------- |
| Summary     | One line with placeholders, at most 1000 characters before filling                        |
| Description | Rich text: bold, italic, underline, strikethrough, inline code, color, headings, quote, lists, code blocks |
| Issue type  | Required; the issue types of the platform project, without sub-tasks                      |
| Labels      | Badges: Enter, comma or space adds one (no spaces in Jira labels), at most 20             |
| Epic        | Parent issue key (`PROJ-123`), optional; **Verify** looks it up; sent as `parent`         |

The summary (plain text) and description (rich text with a toolbar and Markdown shortcuts such as `**bold**`, `- `, `# `) are Lexical fields where each placeholder is an inline block. Typing `@` opens a menu of the placeholders at the caret, each with an example value for the schema (`ISSUE_TEMPLATE_PLACEHOLDER_EXAMPLES`, also in a block's tooltip); Enter or Tab inserts the highlighted one. Placeholders (`IssueTemplatePlaceholder`) are saved as `{{title}}`,
`{{details}}`, `{{rule}}`, `{{severity}}`, `{{status}}`, `{{count}}`, `{{raised}}`, `{{subject}}`, `{{url}}` (the
issue page); a typed or pasted `{{key}}` becomes a block. Unknown placeholders are kept as typed.

**AI** on the description toolbar (needs `GEMINI_API_KEY` on the API) swaps the toolbar for a prompt; the content stays editable and is read only, under a light overlay, only while AI is changing it. The `template-editor` agent (CopilotKit + Gemini `GEMINI_MODEL`, default `gemini-3.5-flash`) gets the template as Markdown and the placeholders, and replaces the whole description through the `replaceTemplate` frontend tool; its one-line answer shows in the status pill. Text colors are not sent, so a template rewritten by AI loses them. Ctrl+Z undoes the change after closing AI.

## Export to Jira

Issues page → select issues → **Export** → **Export to Jira** (permission `repo:analysis`, shown only when Jira is
active with `issue:create`).

- One Jira issue per selected issue, in the platform project, with the issue type, labels and epic of its schema
  template. Every selected schema needs a template (`422 PLATFORM_TEMPLATE_MISSING`, checked before anything is
  created); the dialog names the missing ones.
- The created Jira issue links back to the issue page (Jira remote link titled with the summary, global id
  `pea:issue-subject:<id>`). A failed link is only logged: the Jira issue stays created and saved.
- Before creating, a subject without a saved link is looked up in Jira by that remote link
  (`issue in issuesWithRemoteLinksByGlobalId(...)`, `POST /rest/api/3/search/jql`, also by the issue page URL of
  older tickets). A match is reused (`(existing)`) and its saved link restored, so a re-export never duplicates a
  ticket whose saved link was lost.
- With a template: summary and description are the template, filled by the web; an empty summary falls back to the
  title. The rich text description (stored as editor JSON) is turned into Jira markup by the web (`*bold*`, `_italic_`,
  `+underline+`, `-strike-`, `{{code}}`, `{color:#de350b}…{color}`, `h2.`, `*` / `#` lists, `{quote}`, `{noformat}`,
  `{{url}}` as a link) and sent with `descriptionFormat: wiki`; placeholder values are escaped outside code blocks.
  Older Markdown templates are sent as Markdown. The picked fields then only apply to the clipboard and CSV.
- The summary is put on one line and cut to 255 characters; the description is converted from Markdown to Jira wiki
  markup (`h2.`, `*bold*`, `{noformat}`); `[ ] { } |` are escaped outside code.
- The created key is saved per **issue subject** (`issue_subject_links`), so the same rule + subject is exported
  once, whatever the analysis: exporting it again returns the existing Jira issue (`(existing)`).
- The web sends `MAX_JIRA_EXPORT_ISSUES` (10) issues per request, one after the other. If a request fails, the
  issues created before it keep their link; exporting again skips them.
- The Jira keys show as **Jira KEY** badges at the top right of each issue in the list and as **Tickets** on the
  issue page, opening the Jira issue in a new tab.

## API

| Route                                | Permission                         | Does                                                       |
| ------------------------------------ | ---------------------------------- | ---------------------------------------------------------- |
| `GET /rest/platforms`                | `repo:view` or `manager:platform`  | Type, active and features of each saved platform           |
| `GET /rest/platforms/jira`           | `manager:platform`                 | Jira settings, `hasApiToken` instead of the token          |
| `PUT /rest/platforms/jira`           | `manager:platform`                 | Saves the settings; `apiToken` optional (see above)        |
| `POST /rest/platforms/jira/connections` | `manager:platform`              | Tests `url` / `email` / `apiToken`, returns the projects   |
| `POST /rest/platforms/jira/issues`   | `repo:analysis`                    | `{ issues: [{ issueId, summary, description, descriptionFormat?, url }] }`, max 10; `wiki` is sent as is |
| `GET /rest/platforms/jira/issues/:key` | `manager:platform`               | A Jira issue of the saved connection (`404 PLATFORM_ISSUE_NOT_FOUND`), e.g. the epic |
| `GET /rest/platforms/jira/templates` | `repo:analysis` or `manager:platform` | Saved templates                                         |
| `PUT /rest/platforms/jira/templates/:schema` | `manager:platform`         | Creates or updates the template of `schema`                |
| `DELETE /rest/platforms/jira/templates/:schema` | `manager:platform`      | Removes it (`204`)                                         |
| `* /rest/ai/copilotkit/*`            | `manager:platform`                 | CopilotKit runtime of the AI agents; `422 AI_NOT_CONFIGURED` without `GEMINI_API_KEY` |

Jira errors: `401`/`403` → `422 PLATFORM_AUTH_FAILED`; other refusals → `502 PLATFORM_REQUEST_FAILED` (the Jira
body is logged); network errors and the 15 s timeout → `502 PLATFORM_UNREACHABLE`. Jira not saved or turned off:
`422 PLATFORM_NOT_CONFIGURED`; feature off: `422 PLATFORM_FEATURE_DISABLED`.
