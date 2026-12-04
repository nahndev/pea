# Support Jira ticket template per schema

## Currently

- `Export to Jira` in the issues export dialog ([issue-export-dialog.tsx](../../apps/web/src/modules/issues/components/issue-export-dialog.tsx)) builds each ticket on the web side with `toJiraIssueInput` ([issue-export.ts](../../apps/web/src/modules/issues/issue-export.ts)):
  - summary: the `Copy as title` text (`issueTitle(rule, subject)`)
  - description: the `Copy details` Markdown with the fields picked in the dialog (`Details`, `Rule`, `Severity`, `Status`, `Count`, `Raised`, `Subject`), minus `Title`
- The API ([jira-export.service.ts](../../apps/api/src/modules/platforms/jira-export.service.ts)) only trims the summary to one line (`MAX_JIRA_SUMMARY_LENGTH`), converts the description to Jira wiki markup ([jira-wiki.ts](../../apps/api/src/modules/platforms/jira-wiki.ts)) and cuts it at `MAX_JIRA_DESCRIPTION_LENGTH`.
- The other Jira fields come from the single Jira config (`/platforms/jira`, `platforms.settings`): `projectKey`, `issueType`, `labels` ([platforms.types.ts](../../apps/api/src/modules/platforms/platforms.types.ts)), the same for every issue.
- The ticket layout is the same for every analysis schema (`AnalysisSchema`: `API`, `QUERY`, `BUG`, `FRONTEND`, `N_PLUS_ONE`), although each schema has different rules and subjects (endpoint, SQL query, stack trace, page, …):
  - no way to word the summary/description per schema (e.g. `[N+1] <endpoint>` vs `[Bug] <message>`), add fixed text (steps, owner, links) or reorder sections
  - no way to send a schema to another project, issue type or label set
  - the layout is code, so any change needs a release
- The ticket layout depends on what the user picks in the dialog each time, so tickets from different users are not consistent.

## Acceptance Criteria

- [x] On Jira setup page
- [x] Add schema editor for every `schema`
- [x] Every include title, content, labels, ticket type, epic, ...
- [x] Template editor with placeholder is ticket record
- [x] Using @ for insert placeholder
- [x] When export issues to Jira, using this template to build content

## Solutions

- [x] DB ([schema.prisma](../../apps/api/prisma/schema.prisma), migration `20261204064527_yes`): `platform_templates` with `platform_type`, `schema` (unique pair), `summary`, `description` and `settings` (Jira `projectKey`, `issueType`, `labels`, `parentKey`)
- [x] `@tomato/constants`: `IssueTemplatePlaceholder` (`title`, `details`, `rule`, `severity`, `status`, `count`, `raised`, `subject`, `url`), `JIRA_ISSUE_KEY_PATTERN`, `MAX_JIRA_TEMPLATE_SUMMARY_LENGTH`; `@tomato/types`: `JiraTemplateView`, `IssueView.rule.schema`
- [x] API ([platforms module](../../apps/api/src/modules/platforms/)):
  - `GET /rest/platforms/jira/templates` (`repo:analysis` or `manager:platform`), `PUT|DELETE /rest/platforms/jira/templates/:schema` ([jira-templates.service.ts](../../apps/api/src/modules/platforms/jira-templates.service.ts))
  - `Export to Jira` uses the project / issue type of the issue's schema template (empty: the platform's), adds its labels and sends the epic as `parent`
- [x] Web:
  - Lexical (`lexical`, `@lexical/react` 0.53.0) template fields ([placeholder-field.tsx](../../apps/web/src/modules/platforms/components/placeholder-field.tsx)): plain text, placeholders are inline blocks ([template-placeholder-node.tsx](../../apps/web/src/modules/platforms/components/template-placeholder-node.tsx)) saved as `{{key}}`; `@` opens a menu at the caret (filter, arrows, Enter / Tab inserts the highlighted one, Escape); typed or pasted `{{key}}` become blocks; the summary stays on one line
  - `Templates` section on `/platforms/jira`, one tab per schema (`Custom` badge when saved) with [jira-template-editor.tsx](../../apps/web/src/modules/platforms/components/jira-template-editor.tsx): summary, description, project, issue type, labels, epic, `Save template` / `Remove template`; starts from the default export layout
  - description: Lexical rich text ([rich-template-field.tsx](../../apps/web/src/modules/platforms/components/rich-template-field.tsx), [rich-template-toolbar.tsx](../../apps/web/src/modules/platforms/components/rich-template-toolbar.tsx)): block type (text, headings, quote, code block, lists), bold, italic, underline, strikethrough, inline code, Jira text colors, undo / redo, Markdown shortcuts; stored as editor JSON (older Markdown templates are imported)
  - [jira-template-wiki.ts](../../apps/web/src/modules/platforms/components/jira-template-wiki.ts): the rich text template to Jira markup with the placeholders filled and escaped; sent with `descriptionFormat: wiki` (`JiraDescriptionFormat`, API skips its Markdown conversion); `MAX_JIRA_TEMPLATE_DESCRIPTION_LENGTH` 200 000
  - export dialog: `fillTemplate` fills the schema template per issue ([issue-export.ts](../../apps/web/src/modules/issues/issue-export.ts)); without a template, the picked fields as before
- [x] Docs: [platforms.md](../../docs/platforms.md)
- [x] Platform keeps only the project; issue type (required) and labels are per template, the template has no project; Export to Jira needs a template for every selected schema (`PLATFORM_TEMPLATE_MISSING`)
- [x] Templates show under `Features → Create issues` while it is ticked; template editor: labels as badges ([labels-input.tsx](../../apps/web/src/modules/platforms/components/labels-input.tsx)), `Verify` for the epic (`GET /rest/platforms/jira/issues/:key`, `PLATFORM_ISSUE_NOT_FOUND`), borderless toolbar, gray placeholder blocks, more padding
- [x] The created Jira issue links back to the issue page (Jira remote link, `url` sent with each exported issue)
- [x] Each placeholder shows an example value per schema, in the `@` menu and the block tooltip (`ISSUE_TEMPLATE_PLACEHOLDER_EXAMPLES`, taken from real issues)
- [x] Re-export never duplicates: a subject without a saved link is looked up in Jira by its remote link id (`pea:issue-subject:<id>`) and reused; the remote link is created before the link is saved
- [x] Jira link as a badge at the top right of each issue in the list ([platform-links.tsx](../../apps/web/src/modules/platforms/components/platform-links.tsx))
