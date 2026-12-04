# Deploy with Docker Compose

This guide runs Pea on one server with Docker Compose: PostgreSQL, the API and the web app, each in its own container. Use [docker-compose.prod.yml](docker-compose.prod.yml). The root [docker-compose.yml](docker-compose.yml) is only the local development database.

## What runs

| Service    | Image                                  | Reachable from                       | Data                                                         |
| ---------- | -------------------------------------- | ------------------------------------ | ------------------------------------------------------------ |
| `postgres` | `postgres:17-alpine`                   | `api` only                           | volume `postgres-data`                                       |
| `api`      | built from `apps/api/Dockerfile`       | `web` only (port 3001 in the network) | volume `uploads` (stored logs), `./storage` read-only at `/storage` |
| `web`      | built from `apps/web/Dockerfile`       | the host, on `WEB_PORT` (default 8024) | none                                                         |

The browser only talks to `web`. Next.js forwards every `/rest/*` request to `http://api:3001`, so the API needs no public port and no CORS. Swagger stays available at `/rest/docs` through the web app.

When the `api` container starts, it applies pending database migrations (`prisma migrate deploy`) and then starts the server. It also schedules the active cron triggers of every job.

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

2. Build and start:

   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```

   The first build takes a few minutes. `web` starts once `api` reports healthy.

3. Create the first user and the default rules and metrics:

   ```bash
   docker compose -f docker-compose.prod.yml exec api pnpm seed
   ```

   The seed creates the user `admin` with the password `admin` (or `ADMIN_PASSWORD`), only when no user exists yet. Running it again is safe.

4. Open `http://<server>:8024`, sign in as `admin` / `admin`, then change the password right away in **Users** → **Administrator**.

## Configuration

Every value has a default. To change one, put it in a `.env` file at the root of the repository (gitignored; Compose reads it on its own). A change takes effect after `up -d` again.

| Variable                  | Default     | Description                                                                                                                                                                                  |
| ------------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POSTGRES_PASSWORD`       | `pea`       | Optional: PostgreSQL is not published outside Docker. Set it before the first start and keep it; use only URL-safe characters (letters, digits, `- _ . ~`).                                |
| `ADMIN_PASSWORD`          | `admin`     | Used only by `pnpm seed` to create `admin`. Change the password in the app after the first sign-in.                                                                                          |
| `TZ`                      | `UTC`       | Time zone of the API. Job schedules (`0 1 * * *` = 01:00 in this zone) and `{date}` / `{time}` in log file names use it. Example: `Asia/Ho_Chi_Minh`.                                         |
| `SECRET_KEY`              | none        | Needed only for **Third-party platform → Jira**: encrypts the saved API token. At least 32 characters (`openssl rand -base64 32`). **Never change it once used**: the saved token can no longer be read and must be entered again. |
| `GEMINI_API_KEY`          | none        | Needed only for **AI** (e.g. `AI` in the Jira template editor). A Gemini API key from https://aistudio.google.com/apikey; AI is off when empty. |
| `GEMINI_MODEL`            | `gemini-3.5-flash` | Gemini model of the AI features, e.g. `gemini-3.8-flash`, `gemini-3.5-flash-lite`. |
| `WEB_PORT`                | `8024`      | Host port of the web app.                                                                                                                                                                     |
| `POSTGRES_USER`, `POSTGRES_DB` | `pea`  | Optional. Change them only before the first start.                                                                                                                                            |

## Logs for jobs

Jobs read log files only inside `/storage` in the `api` container, which is the `storage/` folder of the repository on the host.

- A resource **file pattern** is relative to that folder. For example, `frontend_performance/prod-{date}.log` reads `storage/frontend_performance/prod-2026-11-30.log` on 30 November 2026.
- An absolute pattern must start with `/storage/`. Any path outside it fails with "The log file is outside the shared storage folder."
- Write or copy the logs into `storage/` (for example with `rsync` from cron) before the job's schedule.
- `{date}` / `{time}` are the run time plus the job's **log date offset**. To analyse a full day, schedule the job just after midnight with `-1` day: it reads yesterday's file, e.g. `prod-2026-11-29.log` on 30 November.
- When a run says "The log file does not exist.", the run page shows the full path it looked for. Check it with:

  ```bash
  docker compose -f docker-compose.prod.yml exec api ls -l /storage/<folder>
  ```

## Update to a new version

```bash
git pull
docker compose -f docker-compose.prod.yml up -d --build
```

A server set up with a `deploy.env` file must rename it first: `mv deploy.env .env`.

New migrations are applied when `api` restarts. Back up the database first (see below) when the release notes in [changelogs/](changelogs) mention a database change.

## Day-to-day commands

Shorten the commands with an alias:

```bash
alias pea='docker compose -f docker-compose.prod.yml'
```

| Task                                    | Command                       |
| --------------------------------------- | ----------------------------- |
| Status and health                       | `pea ps`                      |
| Follow the logs (API, scheduler, jobs)  | `pea logs -f api`             |
| Restart one service                     | `pea restart api`             |
| Stop everything (data is kept)          | `pea down`                    |
| Open a database shell                   | `pea exec postgres psql -U pea pea` |

Do not run `down -v`: it deletes the `postgres-data` and `uploads` volumes.

## HTTPS

The stack serves plain HTTP. For HTTPS, put a reverse proxy (Nginx, Caddy, Traefik) in front of `WEB_PORT`. Nothing else needs to be set: the session cookie becomes `Secure` on its own. The proxy only needs to forward to the web app; `/rest` goes through it.

## Troubleshooting

- **`api` keeps restarting:** run `pea logs api`. "Invalid environment variables" names the wrong value in `.env`. A database error usually means `POSTGRES_PASSWORD` was changed after the first start: PostgreSQL keeps the password it was created with.
- **`web` never starts:** it waits for `api` to be healthy; fix `api` first.
- **Build fails on fonts or packages:** the build server needs internet access (see [Requirements](#requirements)).
- **Jobs run at the wrong hour or read the wrong date:** set `TZ` and restart `api`.
