// Packages the output of build-app.mjs as release/Pea-<version>-<arch>.dmg
import { nodeFileTrace } from '@vercel/nft';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, realpathSync, rmSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';

const DESKTOP_DIR = join(import.meta.dirname, '..');
const ROOT_DIR = join(DESKTOP_DIR, '../..');
const API_DIR = join(ROOT_DIR, 'apps/api');
const STAGE_DIR = join(DESKTOP_DIR, 'stage');
/** Never packaged: `.env` files hold the secrets of the developer */
const isPrivate = (path) => /^\.env(\.|$)/.test(basename(path));

/** Keeps the pnpm links, so packages still find their dependencies */
const copy = (from, to) =>
  cpSync(from, to, { recursive: true, verbatimSymlinks: true, filter: (source) => !isPrivate(source) });

async function stageCore() {
  const packageDir = (name, from = API_DIR) => realpathSync(join(from, 'node_modules', name));
  const prismaDir = packageDir('prisma');
  const swaggerDir = packageDir('@nestjs/swagger');
  const entries = readdirSync(join(API_DIR, 'dist-desktop'), { recursive: true })
    .filter((file) => file.endsWith('.js'))
    .map((file) => join(API_DIR, 'dist-desktop', file));
  const { fileList } = await nodeFileTrace(
    [...entries, join(prismaDir, 'build/index.js'), join(API_DIR, 'prisma.config.ts')],
    { base: ROOT_DIR },
  );

  const files = [...fileList].map((file) => join(ROOT_DIR, file));
  // Read by path at runtime, which the trace does not see
  const extras = [
    join(API_DIR, 'node_modules/prisma'),
    join(API_DIR, 'prisma/schema.prisma'),
    join(API_DIR, 'prisma/migrations'),
    join(prismaDir, 'build'),
    realpathSync(join(prismaDir, '../@prisma/engines')),
    realpathSync(join(swaggerDir, '../../swagger-ui-dist')),
  ];
  for (const source of [...files, ...extras]) {
    if (isPrivate(source)) continue;
    const target = join(STAGE_DIR, 'core', relative(ROOT_DIR, source));
    mkdirSync(dirname(target), { recursive: true });
    copy(source, target);
  }
}

rmSync(STAGE_DIR, { recursive: true, force: true });
await stageCore();
copy(join(ROOT_DIR, 'apps/web/.next-desktop/standalone'), join(STAGE_DIR, 'web'));

execFileSync('pnpm', ['exec', 'electron-builder', '--mac', '--publish', 'never'], { cwd: DESKTOP_DIR, stdio: 'inherit' });
rmSync(STAGE_DIR, { recursive: true, force: true });
// Large, and already in the dmg
rmSync(join(DESKTOP_DIR, 'release', `mac-${process.arch}`), { recursive: true, force: true });
