# Deploy with Docker Compose

This guide runs Pea on one server with Docker Compose: PostgreSQL, the API and the web app, each in its own container. Use [docker-compose.prod.yml](docker-compose.prod.yml). The root [docker-compose.yml](docker-compose.yml) is only the local development database.

## What runs

| Service    | Image                                  | Reachable from                       | Data                                                         |
| ---------- | -------------------------------------- | ------------------------------------ | ------------------------------------------------------------ |
| `postgres` | `postgres:17-alpine`                   | `api` only                           | volume `postgres-data`                                       |
| `api`      | built from `apps/api/Dockerfile`       | `web` only (port 3001 in the network) | volume `uploads` (stored logs), `LOG_DIR` read-only at `/storage` |
| `web`      | built from `apps/web/Dockerfile`       | the host, on `WEB_PORT` (default 3000) | none                                                         |

The browser only talks to `web`. Next.js forwards every `/rest/*` request to `http://api:3001`, so the API needs no public port and no CORS. Swagger stays available at `/rest/docs` through the web app.

When the `api` container starts, it applies pending database migrations (`prisma migrate deploy`) and then starts the server. It also schedules every active job.

## Requirements

- Docker Engine with Compose v2 (`docker compose version`).
- Git, to get the code.
- While building, network access to Docker Hub, the npm registry and Google Fonts. The web build downloads its fonts.
- About 2 GB of free disk space for the images.

## First deploy

1. Get the code:

   ```bash
   git clone https://github.com/nahndev/pea.git
   cd pea
   ```

2. Create `deploy.env` from the template. It is gitignored:

   ```bash
   cp deploy.env.example deploy.env
   ```

   Set at least these three values:

   ```bash
   POSTGRES_PASSWORD=<letters, digits, - _ . ~ only>
   DATABASE_CONNECTION_KEY=<output of: openssl rand -base64 32>
   ADMIN_PASSWORD=<password of the first user, admin>
   ```

   See [Configuration](#configuration) for the other values.

3. Build and start:

   ```bash
   docker compose -f docker-compose.prod.yml --env-file deploy.env up -d --build
   ```

   The first build takes a few minutes. `web` starts once `api` reports healthy.

4. Create the first user and the default rules and metrics:

   ```bash
   docker compose -f docker-compose.prod.yml --env-file deploy.env exec api pnpm seed
   ```

   The seed creates the user `admin` with `ADMIN_PASSWORD`, only when no user exists yet. Running it again is safe.

5. Open `http://<server>:3000` and sign in as `admin`.

## Configuration

Every value lives in `deploy.env`. A change takes effect after `up -d` again.

| Variable                  | Default     | Description                                                                                                                                                                                  |
| ------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POSTGRES_PASSWORD`       | required    | Password of Pea's PostgreSQL. It is put into the database URL, so use only URL-safe characters.                                                                                              |
| `DATABASE_CONNECTION_KEY` | required    | Encrypts the database connections saved in **Databases**. At least 32 characters. **Never change it after the first use**: saved connections can no longer be decrypted.                      |
| `ADMIN_PASSWORD`          | empty       | Used only by `pnpm seed` to create `admin`.                                                                                                                                                   |
| `TZ`                      | `UTC`       | Time zone of the API. Job schedules (`0 1 * * *` = 01:00 in this zone) and `{date}` / `{time}` in log file names use it. Example: `Asia/Ho_Chi_Minh`.                                         |
| `LOG_DIR`                 | `./storage` | Host folder with the logs that jobs read, mounted read-only at `/storage` in `api`. Relative paths start from the repository folder.                                                       |
| `WEB_PORT`                | `3000`      | Host port of the web app.                                                                                                                                                                     |
| `SESSION_COOKIE_SECURE`   | `false`     | Set `true` once the site is served over HTTPS (see [HTTPS](#https)). With `true` on plain HTTP, sign-in does not stick.                                                                       |
| `POSTGRES_USER`, `POSTGRES_DB` | `pea`  | Optional. Change them only before the first start.                                                                                                                                            |

## Logs for jobs

Jobs read log files only inside `/storage` in the `api` container, which is `LOG_DIR` on the host.

- A log source **file pattern** is relative to that folder. For example, `frontend_performance/prod-{date}.log` reads `$LOG_DIR/frontend_performance/prod-2026-11-30.log` on 30 November 2026.
- An absolute pattern must start with `/storage/`. Any path outside it fails with "The log file is outside the shared storage folder."
- Point `LOG_DIR` at the folder where your applications write their logs, or copy the logs there (for example with `rsync` from cron) before the job's schedule.
- When a run says "The log file does not exist.", the run page shows the full path it looked for. Check it with:

  ```bash
  docker compose -f docker-compose.prod.yml --env-file deploy.env exec api ls -l /storage/<folder>
  ```

## Update to a new version

```bash
git pull
docker compose -f docker-compose.prod.yml --env-file deploy.env up -d --build
```

New migrations are applied when `api` restarts. Back up the database first (see below) when the release notes in [changelogs/](changelogs) mention a database change.

## Day-to-day commands

Shorten the commands with an alias:

```bash
alias pea='docker compose -f docker-compose.prod.yml --env-file deploy.env'
```

| Task                                    | Command                       |
| --------------------------------------- | ----------------------------- |
| Status and health                       | `pea ps`                      |
| Follow the logs (API, scheduler, jobs)  | `pea logs -f api`             |
| Restart one service                     | `pea restart api`             |
| Stop everything (data is kept)          | `pea down`                    |
| Open a database shell                   | `pea exec postgres psql -U pea pea` |

Do not run `down -v`: it deletes the `postgres-data` and `uploads` volumes.

## Backup and restore

The data to keep is the `postgres-data` volume (everything) and the `uploads` volume (the log files stored with each analysis).

Back up:

```bash
pea exec -T postgres pg_dump -U pea -Fc pea > pea-$(date +%F).dump
docker run --rm -v pea_uploads:/data -v "$PWD":/backup alpine tar czf /backup/uploads-$(date +%F).tgz -C /data .
```

Restore into a running stack:

```bash
pea stop api web
pea exec -T postgres pg_restore -U pea -d pea --clean --if-exists < pea-2026-11-30.dump
docker run --rm -v pea_uploads:/data -v "$PWD":/backup alpine tar xzf /backup/uploads-2026-11-30.tgz -C /data
pea start api web
```

Keep `deploy.env` with the backups. Without the same `DATABASE_CONNECTION_KEY`, the saved database connections cannot be read.

## HTTPS

The stack serves plain HTTP. For HTTPS, put a reverse proxy (Nginx, Caddy, Traefik) in front of `WEB_PORT`, then set `SESSION_COOKIE_SECURE=true` and run `up -d` again. The proxy only needs to forward to the web app; `/rest` goes through it.

## Troubleshooting

- **`api` keeps restarting:** run `pea logs api`. "Invalid environment variables" names the wrong value in `deploy.env`. A database error usually means `POSTGRES_PASSWORD` was changed after the first start: PostgreSQL keeps the password it was created with.
- **`web` never starts:** it waits for `api` to be healthy; fix `api` first.
- **Build fails on fonts or packages:** the build server needs internet access (see [Requirements](#requirements)).
- **Jobs run at the wrong hour or read the wrong date:** set `TZ` and restart `api`.
