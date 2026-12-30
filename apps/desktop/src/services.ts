import { mkdir } from 'node:fs/promises';
import { type Database, startDatabase } from './database';
import { API_HEALTH_URL, API_PORT, DesktopError, LOCAL_HOST, WEB_PORT, WEB_URL } from './desktop.constants';
import { DesktopException } from './desktop-exception';
import { reservePort, waitForUrl } from './network';
import { type NodeProcess, type NodeProcessOptions, startNodeProcess } from './node-process';
import { AppPath, DataPath } from './paths';
import { loadSecrets } from './secrets';

/** Database, api and web app, started in that order, stopped in reverse */
export class Services {
  private database?: Database;
  private readonly processes: NodeProcess[] = [];
  private isStopping = false;

  constructor(private readonly onCrash: (error: DesktopException) => void) {}

  async start(): Promise<void> {
    await Promise.all(
      [DataPath.UPLOADS, DataPath.STORAGE, DataPath.LOGS].map((path) => mkdir(path, { recursive: true })),
    );
    await Promise.all([reservePort(WEB_PORT), reservePort(API_PORT)]);

    const { databasePassword, secretKey } = loadSecrets();
    this.database = await startDatabase(databasePassword);
    await this.run(
      {
        name: 'api',
        entry: AppPath.API_ENTRY,
        env: {
          HOST: LOCAL_HOST,
          PORT: String(API_PORT),
          DATABASE_URL: this.database.url,
          UPLOAD_DIR: DataPath.UPLOADS,
          SHARE_STORAGE_DIR: DataPath.STORAGE,
          SECRET_KEY: secretKey,
        },
      },
      API_HEALTH_URL,
    );
    await this.run(
      { name: 'web', entry: AppPath.WEB_ENTRY, env: { HOSTNAME: LOCAL_HOST, PORT: String(WEB_PORT) } },
      `${WEB_URL}/login`,
    );
  }

  async stop(): Promise<void> {
    this.isStopping = true;
    for (const process of this.processes.reverse()) await process.stop();
    await this.database?.stop();
  }

  private async run(options: NodeProcessOptions, readyUrl: string): Promise<void> {
    const process = startNodeProcess(options);
    this.processes.push(process);
    let isReady = false;
    const crashed = process.exited.then((code) => {
      const error = new DesktopException(DesktopError.SERVICE_STOPPED, `${options.name}, exit code ${code}`);
      if (!isReady) throw error;
      if (!this.isStopping) this.onCrash(error);
    });
    await Promise.race([waitForUrl(readyUrl), crashed]);
    isReady = true;
  }
}
