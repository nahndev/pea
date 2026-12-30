// Builds the api, the web app (standalone) and the desktop shell
import { execFileSync } from 'node:child_process';
import { cpSync } from 'node:fs';
import { join } from 'node:path';

const ROOT_DIR = join(import.meta.dirname, '../../..');
const WEB_DIR = join(ROOT_DIR, 'apps/web');
/** Same port as `API_PORT` in src/desktop.constants.ts: Next.js writes it in the build */
const API_URL = 'http://127.0.0.1:47311';

const build = (task, filter, env = {}) =>
  execFileSync('pnpm', ['turbo', 'run', task, `--filter=${filter}`], {
    cwd: ROOT_DIR,
    env: { ...process.env, ...env },
    stdio: 'inherit',
  });

// In folders of their own: `pnpm dev` keeps running
build('build:desktop', '@tomato/api');
build('build', '@tomato/desktop');
build('build', '@tomato/web', { API_URL, BUILD_TARGET: 'desktop' });

// Left out of the standalone output by Next.js
cpSync(join(WEB_DIR, '.next-desktop/static'), join(WEB_DIR, '.next-desktop/standalone/apps/web/.next-desktop/static'), {
  recursive: true,
});
