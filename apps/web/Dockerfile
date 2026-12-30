# Build context: repo root (docker-compose.prod.yml)
FROM node:22-bookworm-slim AS base
ENV COREPACK_HOME=/corepack COREPACK_ENABLE_DOWNLOAD_PROMPT=0 NEXT_TELEMETRY_DISABLED=1
RUN corepack enable && corepack prepare pnpm@12.6.0 --activate && chmod -R a+rX /corepack
WORKDIR /app

FROM base AS build
# The /rest rewrite to the api is written at build time
ARG API_URL=http://api:3001
ENV API_URL=$API_URL
COPY . .
RUN pnpm install --frozen-lockfile --filter='!@tomato/desktop'
RUN pnpm turbo run build --filter=@tomato/web

FROM base
ARG API_URL=http://api:3001
ENV NODE_ENV=production API_URL=$API_URL
COPY --from=build /app /app
WORKDIR /app/apps/web
USER node
EXPOSE 3000
CMD ["pnpm", "start"]
