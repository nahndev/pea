import { app } from 'electron';
import { readdirSync, realpathSync } from 'node:fs';
import { join } from 'node:path';

const rootDir = join(app.getAppPath(), '../..');
// Packaged: copied by scripts/build-mac.mjs, same layout as the repo
const apiDir = join(app.isPackaged ? join(process.resourcesPath, 'core') : rootDir, 'apps/api');
const webDir = app.isPackaged
  ? join(process.resourcesPath, 'web')
  : join(rootDir, 'apps/web/.next-desktop/standalone');
const dataDir = app.getPath('userData');

export const AppPath = {
  API_ENTRY: join(apiDir, 'dist-desktop/main.js'),
  WEB_ENTRY: join(webDir, 'apps/web/server.js'),
  SEED_ENTRY: join(app.getAppPath(), 'dist/seed.cjs'),
  PRISMA_ENTRY: join(apiDir, 'node_modules/prisma/build/index.js'),
  PRISMA_CONFIG: join(apiDir, 'prisma.config.ts'),
  MCP_BRIDGE: join(app.getAppPath(), 'dist/mcp-bridge.js'),
  SPLASH: join(app.getAppPath(), 'static/splash.html'),
} as const;

/** Named after the platform, e.g. `schema-engine-darwin-arm64` */
export function findSchemaEngine(): string {
  const enginesDir = join(realpathSync(join(apiDir, 'node_modules/prisma')), '../@prisma/engines');
  const engine = readdirSync(enginesDir).find((file) => file.startsWith('schema-engine-'));
  return join(enginesDir, engine ?? '');
}

export const DataPath = {
  ROOT: dataDir,
  POSTGRES: join(dataDir, 'postgres'),
  UPLOADS: join(dataDir, 'uploads'),
  STORAGE: join(dataDir, 'storage'),
  LOGS: join(dataDir, 'logs'),
  SECRETS: join(dataDir, 'secrets.json'),
  MCP: join(dataDir, 'mcp.json'),
} as const;
