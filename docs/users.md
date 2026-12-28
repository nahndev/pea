# Users and permissions

Every page and API route needs a signed-in user. A user belongs to one group, and the group's permissions decide
what the user can do.

## Permissions

`Permission` in `@tomato/constants`:

| Permission           | Grants                                                                              |
| -------------------- | ----------------------------------------------------------------------------------- |
| `repo:view`          | Repos, analyses, issues, metric results and trends                                  |
| `repo:analysis`      | Create and rename repos, run and re-run analyses, change issue status, export to Jira; list add-ons |
| `repo:delete`        | Delete repos                                                                        |
| `manager:rule`       | Rules menu                                                                          |
| `manager:condition`  | Conditions menu (also lists metrics)                                                |
| `manager:metric`     | Metrics and Chart menus                                                             |
| `manager:user`       | Users and Groups menus                                                              |
| `manager:resource`   | Resources menu                                                                      |
| `manager:job`        | Jobs menu with job runs, Run now (also lists resources and repos)                 |
| `manager:platform`   | Third-party platform → Jira menu                                                    |
| `manager:identity`  | Identities menu (aliases of the ids seen in the logs)                               |
| `manager:network`    | System → Network menu (speed test, [network.md](network.md))                        |
| `manager:todo`       | Personal → Todos menu (own todo list, [todos.md](todos.md))                          |

A new permission is added to `Permission`, to `PERMISSION_SECTIONS` (web, `groups.constants.ts`) for its switch,
and to the routes that need it. The seed grants it to `Administrators`.

## API

- `AuthGuard` (global, `APP_GUARD`) reads the `pea_session` cookie and attaches the user to the request. No or an
  unknown session: `401 UNAUTHORIZED`. `@Public()` skips the check (`/health`, login, logout).
- `@RequirePermission(...permissions)` on a controller or method: the user needs **any** of them, otherwise
  `403 FORBIDDEN`. A method decorator replaces the controller one.
- `@AuthUser()` injects the `CurrentUser`.

```ts
@Controller('rules')
@RequirePermission(Permission.MANAGER_RULE)
export class RulesController {}
```

Sessions (`/rest/sessions`):

- `POST` `{ username, password }` sets the cookie (httpOnly, `SameSite=Lax`, 7 days) and returns the `CurrentUser`.
  Wrong username or password: `401 INVALID_CREDENTIALS`.
- `GET /current` returns the `CurrentUser` with its permissions.
- `DELETE /current` ends the session.
- `PATCH /current` `{ name?, username? }` updates the signed-in user, without any permission. The group stays an
  admin decision.
- `PUT /current/password` `{ currentPassword, newPassword }` changes the password and ends the user's other sessions.
  Wrong current password: `400 CURRENT_PASSWORD_INVALID` (not `401`, which would send the web to `/login`).

Only the SHA-256 of the cookie token is stored (`sessions`). Passwords are hashed with scrypt. Usernames are
lowercased. A new password, or deleting the user, ends all of the user's sessions. Permission changes apply on the
next request.

The cookie is marked `Secure` when the sign-in request's `Origin` is `https://`, so HTTPS behind a proxy needs no setting.

## Web

- `/me` (avatar in the sidebar footer) shows the signed-in user's information and password forms, for every user.
- `proxy.ts` redirects to `/login?next=…` when there is no session cookie; the API still validates the session.
- A `401` from the API sends the user to `/login`, then back to the page.
- `RequirePermission` (`@/modules/auth`) renders its children when the user has any of the permissions, else
  `fallback` (nothing by default). `useHasPermission` does the same check in code.

  ```tsx
  <RequirePermission permission={Permission.REPO_DELETE}>
    <DeleteRepoDialog repo={repo} />
  </RequirePermission>
  ```

- Each section has a `layout.tsx` with `RequirePermission` and `<ForbiddenState />` as fallback, so opening a URL
  without the permission shows "No access". `repos/new` and `analyses/new` need `repo:analysis`.
- Header menus, create / rename repo / new analysis / re-analyse (`repo:analysis`), delete repo (`repo:delete`) and the issue
  status select (a badge without `repo:analysis`) are gated. Links to rules and metrics from repo pages
  are plain text without the matching `manager:*` permission.

## First user

`pnpm seed` creates or updates the `Administrators` group with every permission. When no user exists it also creates
`admin` with the password `admin`, or `ADMIN_PASSWORD` when set. Change it on `/me` after the first sign-in.

```sh
ADMIN_PASSWORD='a-long-secret' pnpm seed
```
