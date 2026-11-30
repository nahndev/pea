# Create shared folder for docker and local machine

## Currently

- Only PostgreSQL runs in Docker ([docker-compose.yml](../../docker-compose.yml), host port `5435`); the API and web run on the local machine (`pnpm dev`).
- Volumes of the `postgres` service:
  - `postgres-data`: named volume, not reachable from the local machine.
  - `./docker/postgres/init.sql` → `/docker-entrypoint-initdb.d/init.sql` (read-only): the `docker/` folder is not in the repo, so a fresh volume mounts a missing file (Docker creates an empty directory in its place).
- No folder is shared both ways:
  - Files written inside the container (e.g. `COPY ... TO`, PostgreSQL server logs) are not visible on the local machine.
  - Local files (e.g. [seed/pg-stat-statements.demo.sql](../../seed/pg-stat-statements.demo.sql)) are not visible inside the container; they have to be piped through `psql` or copied with `docker cp`.
- Files the API reads live only on the local machine:
  - Uploads: `UPLOAD_DIR=./uploads` ([.env.example](../../apps/api/.env.example)), relative to `apps/api`, gitignored.
  - Log sources: `filePattern` points to local files on the API server ([log-sources](../../apps/api/src/modules/log-sources)); sample logs (`exceptions.log`, `slow_api.log`) sit at the repo root, gitignored by `*.log`.

## Acceptance Criteria

- [x] Create new folder `storage`
- [x] Config docker allow access it
- [x] Link it same with folder in docker host

## Solutions

- [x] `storage/` at the repo root; only `storage/.gitkeep` is tracked (`storage/*` in [.gitignore](../../.gitignore)).
- [x] Bind mount `./storage:/storage` on the `postgres` service ([docker-compose.yml](../../docker-compose.yml)), read-write, so `storage/x` on the local machine is `/storage/x` in the container.
- [x] Documented in [README.md](../../README.md) (Running the Project).
