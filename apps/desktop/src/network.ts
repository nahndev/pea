import { createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';
import { DesktopError, LOCAL_HOST, POLL_INTERVAL_MS, START_TIMEOUT_MS } from './desktop.constants';
import { DesktopException } from './desktop-exception';

/** Listens on `port` for a moment; 0 picks a free one */
export const reservePort = (port = 0) =>
  new Promise<number>((resolve, reject) => {
    const server = createServer();
    server.once('error', (cause) => reject(new DesktopException(DesktopError.PORT_IN_USE, String(port), { cause })));
    server.listen(port, LOCAL_HOST, () => {
      const address = server.address();
      server.close(() => resolve(typeof address === 'object' && address ? address.port : port));
    });
  });

export async function waitForUrl(url: string): Promise<void> {
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const isReady = await fetch(url).then(
      (response) => response.ok,
      () => false,
    );
    if (isReady) return;
    await sleep(POLL_INTERVAL_MS);
  }
  throw new DesktopException(DesktopError.START_TIMEOUT, url);
}
