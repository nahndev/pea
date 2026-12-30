import { utilityProcess } from 'electron';
import { spawn } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { join } from 'node:path';
import { STOP_TIMEOUT_MS } from './desktop.constants';
import { DataPath } from './paths';

export interface NodeProcessOptions {
  name: string;
  entry: string;
  args?: string[];
  env: Record<string, string>;
}

export interface NodeProcess {
  exited: Promise<number>;
  stop: () => Promise<void>;
}

/** Runs in the data folder, so no `.env` file of the repo is read */
const processOptions = (env: Record<string, string>) => ({
  cwd: DataPath.ROOT,
  env: { ...process.env, NODE_ENV: 'production', ...env },
});

const openLog = (name: string) => createWriteStream(join(DataPath.LOGS, `${name}.log`), { flags: 'a' });

/** Runs a script to its end and returns its exit code; a utility process never ends by itself */
export function runNodeScript({ name, entry, args = [], env }: NodeProcessOptions): Promise<number> {
  const child = spawn(process.execPath, [entry, ...args], {
    ...processOptions({ ...env, ELECTRON_RUN_AS_NODE: '1' }),
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const log = openLog(name);
  child.stdout.pipe(log, { end: false });
  child.stderr.pipe(log, { end: false });
  return new Promise((resolve, reject) => {
    child.once('error', reject);
    child.once('close', (code) => {
      log.end();
      resolve(code ?? 1);
    });
  });
}

export function startNodeProcess({ name, entry, args = [], env }: NodeProcessOptions): NodeProcess {
  const child = utilityProcess.fork(entry, args, {
    serviceName: `pea-${name}`,
    ...processOptions(env),
    stdio: 'pipe',
  });
  const log = openLog(name);
  child.stdout?.pipe(log, { end: false });
  child.stderr?.pipe(log, { end: false });

  let isRunning = true;
  const exited = new Promise<number>((resolve) => {
    child.once('exit', (code) => {
      isRunning = false;
      log.end();
      resolve(code);
    });
  });

  return {
    exited,
    stop: async () => {
      if (!isRunning) return;
      const { pid } = child;
      child.kill();
      const timer = setTimeout(() => {
        if (isRunning && pid) process.kill(pid, 'SIGKILL');
      }, STOP_TIMEOUT_MS);
      await exited;
      clearTimeout(timer);
    },
  };
}
