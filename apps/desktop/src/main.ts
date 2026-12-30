import { app, BrowserWindow, dialog } from 'electron';
import { DesktopError, DesktopErrorMessage } from './desktop.constants';
import { DesktopException } from './desktop-exception';
import { Mcp } from './mcp';
import { createMenu } from './menu';
import { DataPath } from './paths';
import { Services } from './services';
import { createWindow, showApp, showSplash } from './window';

let isReady = false;
let isQuitting = false;
let hasStopped = false;

function showError(error: unknown): void {
  console.error(error);
  const { code, detail } = error instanceof DesktopException ? error : { code: DesktopError.UNKNOWN, detail: String(error) };
  dialog.showErrorBox(DesktopErrorMessage[code], [detail, `Logs: ${DataPath.LOGS}`].filter(Boolean).join('\n'));
}

function fail(error: unknown): void {
  if (isQuitting) return;
  showError(error);
  app.quit();
}

const services = new Services(fail);
const mcp = new Mcp();
let starting: Promise<void> | undefined;

async function openWindow(): Promise<void> {
  const window = createWindow();
  await (isReady ? showApp(window) : showSplash(window));
}

async function start(): Promise<void> {
  createMenu(mcp, showError);
  await openWindow();
  starting = services.start();
  await starting;
  isReady = true;
  await Promise.all(BrowserWindow.getAllWindows().map(showApp));
  await mcp.start().catch(showError);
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
    mcp.stop();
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
