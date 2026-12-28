# Allow edit name of repository

## Currently

- A repository name is set once, on creation, and cannot be changed afterwards. Fixing a typo means deleting the repository (with its analyses and job tasks) and creating it again.
- API ([repos.controller.ts](../../apps/api/src/modules/repos/repos.controller.ts)): `/repos` has list, create, get and delete, but no update endpoint.
- Web ([repo-header.tsx](../../apps/web/src/modules/repos/components/repo-header.tsx)): the repository page only offers **New analysis** and **Delete**.
- Permissions ([permission.constants.ts](../../packages/constants/src/permission.constants.ts)): `repo:view`, `repo:analysis` (also covers create) and `repo:delete`; none is specific to editing.
- `name` and `slug` are both unique ([schema.prisma](../../apps/api/prisma/schema.prisma)). The slug is generated from the name on creation and used in page URLs (`/repos/<slug>/...`), so a rename raises the question of whether the slug, and existing links, change too.
- Creating an analysis finds its repository by name, then by slug, and creates one if neither matches ([repos.service.ts](../../apps/api/src/modules/repos/repos.service.ts)). After a rename, a client still sending the old name could create a duplicate repository.
- Analyses and job tasks reference the repository by id, so a rename does not break them.
- Wanted: edit the name of an existing repository.

## Acceptance Criteria

- [x] Add options, allow edit name of repository

## Solutions

- [x] `PATCH /rest/repos/:idOrSlug` `{ name }` ([repos.controller.ts](../../apps/api/src/modules/repos/repos.controller.ts)), permission `repo:analysis` like create, so no new permission to seed. `409 REPO_ALREADY_EXISTS` when the name is taken, `404 REPO_NOT_FOUND`.
- [x] The slug does not change: existing links keep working, and an analysis sent with the old name still finds the repository when its slug was generated from that name without a suffix.
- [x] **Edit name** button and dialog on the repository page ([edit-repo-dialog.tsx](../../apps/web/src/modules/repos/components/edit-repo-dialog.tsx)); saving refreshes every query, as analyses, metrics and jobs also show the name.
