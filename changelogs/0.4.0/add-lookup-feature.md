# Add lookup feature

## Currently

- The only text search in the app is on Repositories: `GET /rest/repos?search=` ([list-repos-query.dto.ts](../../apps/api/src/modules/repos/dto/list-repos-query.dto.ts)), which matches on `name` (`contains`, case-insensitive), with the box in [repo-search-form.tsx](../../apps/web/src/modules/repos/components/repo-search-form.tsx) (`/repos?q=`).
- Issues can be listed only inside one analysis: `GET /rest/analyses/:analysisId/issues` ([list-issues-query.dto.ts](../../apps/api/src/modules/analysis-result/dto/list-issues-query.dto.ts)) filters by `status`, `severity` and `ruleType`, with no text filter. Metric results are also per analysis (`/analyses/[id]/metrics`).
- A subject (`Subject`: `uuid` v5, `type` `API` / `ERROR` / `PAGE` / `QUERY` / `DEFAULT`, `name`, `context`, `description`; see [subject.ts](../../apps/api/src/modules/subjects/subject.ts)) is shared by every repo and analysis, but:
  - nothing lets a user look up a subject by its name, route or query text;
  - nothing lists where a subject shows up: its issues (`IssueSubject` per rule, with status and Jira links) and its metric results across repos and analyses;
  - the API `subjects` module has no controller, and the web has no `subjects` module or page.
- To answer "is this endpoint, page or query a problem anywhere?", a user opens each repo, then each analysis, and scans its issues and metrics by hand.
- The sidebar ([navigation.constants.ts](../../apps/web/src/shared/lib/navigation.constants.ts)) has no global search or lookup entry, and `@tomato/ui` has no command or search component (no `command` from shadcn).
- Open point: what the lookup targets (subjects only, or issues, rules and repos too), and whether it is a page, a sidebar entry or a global shortcut (⌘K).

## Acceptance Criteria

- [x] Add new menu `Lookup data`
- [x] Menu include list items, every item include `key`, `value`, `display`

## Solutions

- [x] DB ([schema.prisma](../../apps/api/prisma/schema.prisma), migration `add_lookups`): `lookups` with `key`, `value`, `display`, unique per `key` + `value` (e.g. `tid` / `33c1…` / `Acme`)
- [x] `@tomato/constants`: `Permission.MANAGER_LOOKUP`, `LookupSortField`, `LOOKUP_NOT_FOUND` / `LOOKUP_ALREADY_EXISTS`, max lengths and `LOOKUP_KEY_PATTERN` (letters, digits, `_ . -`; no `:` so it fits `[context:tid:<id>]`)
- [x] API [lookups module](../../apps/api/src/modules/lookups/): `GET|POST /rest/lookups` (`ordering`), `GET|PATCH|DELETE /rest/lookups/:id`
- [x] Web: sidebar menu `Lookup data` (section `Analysis`, `/lookups`): sortable list of key / value / display, add and edit forms, delete; `manager:lookup` switch on groups
- [x] Docs: [users.md](../../docs/users.md)
