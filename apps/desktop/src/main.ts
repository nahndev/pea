import { app, BrowserWindow, dialog } from 'electron';
import { DesktopError, DesktopErrorMessage } from './desktop.constants';
import { DesktopException } from './desktop-exception';
import { DataPath } from './paths';
import { Services } from './services';
import { createWindow, showApp, showSplash } from './window';

let isReady = false;
let isQuitting = false;
let hasStopped = false;

function fail(error: unknown): void {
  if (isQuitting) return;
  console.error(error);
  const { code, detail } = error instanceof DesktopException ? error : { code: DesktopError.UNKNOWN, detail: String(error) };
  dialog.showErrorBox(DesktopErrorMessage[code], [detail, `Logs: ${DataPath.LOGS}`].filter(Boolean).join('\n'));
  app.quit();
}

const services = new Services(fail);
let starting: Promise<void> | undefined;

async function openWindow(): Promise<void> {
  const window = createWindow();
  await (isReady ? showApp(window) : showSplash(window));
}

async function start(): Promise<void> {
  await openWindow();
  starting = services.start();
  await starting;
  isReady = true;
  await Promise.all(BrowserWindow.getAllWindows().map(showApp));
}

if (app.requestSingleInstanceLock()) {
  app.on('second-instance', () => {
    const [window] = BrowserWindow.getAllWindows();
    if (!window) return void openWindow();
    if (window.isMinimized()) window.restore();
    window.focus();
  });
  app.on('activate', () => {
    if (app.isReady() && !BrowserWindow.getAllWindows().length) void openWindow();
  });
  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });
  // Waits for a start in progress, so nothing is left running
  app.on('before-quit', (event) => {
    if (hasStopped) return;
    event.preventDefault();
    if (isQuitting) return;
    isQuitting = true;
    void Promise.resolve(starting)
      .catch(() => undefined)
      .then(() => services.stop())
      .catch(console.error)
      .finally(() => {
        hasStopped = true;
        app.quit();
      });
  });
  void app.whenReady().then(start).catch(fail);
} else {
  app.quit();
}
