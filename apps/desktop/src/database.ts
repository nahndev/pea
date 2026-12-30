import EmbeddedPostgres from 'embedded-postgres';
import { createWriteStream, existsSync } from 'node:fs';
import { readFile, realpath, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  DATABASE_NAME,
  DATABASE_USER,
  DesktopError,
  LOCAL_HOST,
  POLL_INTERVAL_MS,
  STOP_TIMEOUT_MS,
} from './desktop.constants';
import { DesktopException } from './desktop-exception';
import { reservePort } from './network';
import { runNodeScript } from './node-process';
import { AppPath, DataPath, findSchemaEngine } from './paths';

const PID_LINE = 0;
const PORT_LINE = 3;

export interface Database {
  url: string;
  stop: () => Promise<void>;
}

const isAlive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

/** Stops the server a crash of the app left running on the same data */
async function stopLeftover(password: string): Promise<void> {
  const lines = await readFile(join(DataPath.POSTGRES, 'postmaster.pid'), 'utf8').then(
    (content) => content.split('\n'),
    () => [],
  );
  const pid = Number(lines[PID_LINE]);
  const port = Number(lines[PORT_LINE]);
  if (!pid || !port || !isAlive(pid)) return;

  // The pid may belong to another program by now: only a server holding this data is stopped
  const client = new EmbeddedPostgres({ port, user: DATABASE_USER, password, onError: () => undefined }).getPgClient(
    'postgres',
    LOCAL_HOST,
  );
  try {
    await client.connect();
    const { rows } = await client.query<{ data_directory: string }>('SHOW data_directory');
    if ((await realpath(rows[0].data_directory)) !== (await realpath(DataPath.POSTGRES))) return;
  } catch {
    return;
  } finally {
    await client.end().catch(() => undefined);
  }

  process.kill(pid, 'SIGINT');
  const deadline = Date.now() + STOP_TIMEOUT_MS;
  while (isAlive(pid) && Date.now() < deadline) await sleep(POLL_INTERVAL_MS);
}

export async function startDatabase(password: string): Promise<Database> {
  await stopLeftover(password);

  const log = createWriteStream(join(DataPath.LOGS, 'postgres.log'), { flags: 'a' });
  const write = (message: unknown) => void log.write(`${String(message).trimEnd()}\n`);
  const port = await reservePort();
  const createServer = (databaseDir: string) =>
    new EmbeddedPostgres({
      databaseDir,
      port,
      user: DATABASE_USER,
      password,
      authMethod: 'scram-sha-256',
      initdbFlags: ['--encoding=UTF8', '--locale-provider=builtin', '--locale=C.UTF-8'],
      postgresFlags: ['-c', `listen_addresses=${LOCAL_HOST}`, '-c', 'unix_socket_directories='],
      onLog: write,
      onError: write,
    });

  const server = createServer(DataPath.POSTGRES);
  try {
    if (!existsSync(DataPath.POSTGRES)) {
      // Renamed once complete: an interrupted run starts over
      const draftDir = `${DataPath.POSTGRES}.tmp`;
      await rm(draftDir, { recursive: true, force: true });
      await createServer(draftDir).initialise();
      await rename(draftDir, DataPath.POSTGRES);
    }
    await server.start();

    const client = server.getPgClient('postgres', LOCAL_HOST);
    await client.connect();
    const { rowCount } = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [DATABASE_NAME]);
    await client.end();
    if (!rowCount) await server.createDatabase(DATABASE_NAME);
  } catch (cause) {
    await server.stop();
    throw new DesktopException(DesktopError.DATABASE_FAILED, undefined, { cause });
  }

  const url = `postgresql://${DATABASE_USER}:${password}@${LOCAL_HOST}:${port}/${DATABASE_NAME}`;
  // Signing the app changes the engine: without its path, Prisma tries to replace it
  const env = { DATABASE_URL: url, PRISMA_SCHEMA_ENGINE_BINARY: findSchemaEngine() };
  const run = async (name: string, entry: string, args: string[], code: DesktopError) => {
    const exitCode = await runNodeScript({ name, entry, args, env });
    if (exitCode !== 0) throw new DesktopException(code, `exit code ${exitCode}`);
  };
  /** The seed creates the first user last */
  const isSeeded = async () => {
    const client = server.getPgClient(DATABASE_NAME, LOCAL_HOST);
    await client.connect();
    try {
      return Boolean((await client.query('SELECT 1 FROM users LIMIT 1')).rowCount);
    } finally {
      await client.end();
    }
  };

  try {
    await run(
      'migrate',
      AppPath.PRISMA_ENTRY,
      ['migrate', 'deploy', '--config', AppPath.PRISMA_CONFIG],
      DesktopError.MIGRATION_FAILED,
    );
    // Only once: the seed resets the rules and conditions the user changed
    if (!(await isSeeded())) {
      await run('seed', AppPath.SEED_ENTRY, [], DesktopError.SEED_FAILED);
      if (!(await isSeeded())) throw new DesktopException(DesktopError.SEED_FAILED);
    }
  } catch (error) {
    await server.stop();
    throw error;
  }

  return { url, stop: () => server.stop() };
}
