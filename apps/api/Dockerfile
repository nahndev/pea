# Build context: repo root (docker-compose.prod.yml)
FROM node:22-bookworm-slim AS base
ENV COREPACK_HOME=/corepack COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN corepack enable && corepack prepare pnpm@12.6.0 --activate && chmod -R a+rX /corepack
WORKDIR /app

FROM base AS build
COPY . .
RUN pnpm install --frozen-lockfile --filter='!@tomato/desktop'
RUN pnpm turbo run build --filter=@tomato/api

FROM base
ENV NODE_ENV=production
COPY --from=build /app /app
RUN mkdir -p /data/uploads && chown node:node /data/uploads
WORKDIR /app/apps/api
USER node
EXPOSE 3001
HEALTHCHECK --interval=10s --timeout=5s --retries=6 \
  CMD node -e "fetch('http://localhost:' + process.env.PORT + '/rest/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
# Applies pending migrations, then starts
CMD ["sh", "-c", "pnpm migrate:deploy && node dist/main.js"]
