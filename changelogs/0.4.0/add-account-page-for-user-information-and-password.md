# Add account page for user information and password

## Currently

- A signed-in user cannot see or change their own account; only an admin can, from **Access → Users** (`/users`, `/users/[id]`).
- API ([users.controller.ts](../../apps/api/src/modules/users/users.controller.ts)): the whole `/rest/users` controller requires `manager:user`.
  - `PATCH /rest/users/:id` ([UpdateUserDto](../../apps/api/src/modules/users/dto/update-user.dto.ts)) updates `name`, `username`, `password` and `groupId`. A new password revokes every session of the user (`authService.revokeUserSessions`).
  - It does not check the current password, so it cannot be opened as is to a user changing their own password.
- Auth ([auth.controller.ts](../../apps/api/src/modules/auth/auth.controller.ts)): `/rest/sessions` only has login (`POST`), `GET current` (the `CurrentUser`: name, group, permissions) and logout (`DELETE current`). There is no endpoint for the current user to update themselves.
- The first admin is seeded with the default password `admin`, and nothing prompts them to change it.
- Web: the sidebar footer [user-menu.tsx](../../apps/web/src/modules/auth/components/user-menu.tsx) shows the avatar (initials), name, group and a sign out button; it links nowhere and has no account or profile page.
- Password rules: `PASSWORD_MIN_LENGTH` / `PASSWORD_MAX_LENGTH` in [users.constants.ts](../../apps/api/src/modules/users/users.constants.ts), hashed with scrypt ([password.ts](../../apps/api/src/common/crypto/password.ts)).
- Wanted: a new page where any signed-in user, whatever their permissions, can view their information (name, username, group) and change their password.

## Acceptance Criteria

- [x] Add new page `/me`
- [x] Open when click on `user` thumbnail
- [x] Allow update information and password for login user

## Solutions

- [x] API, in the users module so it reuses `UsersService` (`AuthModule` cannot import it): `CurrentUserController` on `/rest/sessions/current`, open to every signed-in user.
  - `PATCH` `{ name?, username? }` (`UpdateCurrentUserDto`); `forbidNonWhitelisted` rejects `groupId`, so a user cannot change their own group.
  - `PUT /password` `{ currentPassword, newPassword }` (`ChangePasswordDto`) checks the current password, then ends the user's other sessions and keeps this one (`revokeUserSessions(userId, keepToken)`).
  - Wrong current password: `400 CURRENT_PASSWORD_INVALID`, not `401`, since a `401` sends the web to `/login`.
- [x] Web: `/me` page (`ProfileView` in the users module) with an information form (name, username, read-only group) and a password form (current, new, confirm). The wrong current password shows under its field.
- [x] The avatar and name in the sidebar footer ([user-menu.tsx](../../apps/web/src/modules/auth/components/user-menu.tsx)) link to `/me`.
- [x] [docs/users.md](../../docs/users.md) documents the endpoints and the page.
