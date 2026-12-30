import { BrowserWindow, shell } from 'electron';
import { WEB_URL } from './desktop.constants';
import { AppPath } from './paths';

const EXTERNAL_PROTOCOLS = ['http:', 'https:', 'mailto:'];
const WINDOW_OPTIONS = { width: 1440, height: 900, minWidth: 960, minHeight: 600 };

const isAppUrl = (url: string) => URL.canParse(url) && new URL(url).origin === WEB_URL;

const openExternal = (url: string) => {
  if (URL.canParse(url) && EXTERNAL_PROTOCOLS.includes(new URL(url).protocol)) void shell.openExternal(url);
};

/** Only the app itself opens in a window; other links go to the browser */
function guardLinks(window: BrowserWindow): void {
  const { webContents } = window;
  webContents.setWindowOpenHandler(({ url }) => {
    if (isAppUrl(url)) return { action: 'allow', overrideBrowserWindowOptions: WINDOW_OPTIONS };
    openExternal(url);
    return { action: 'deny' };
  });
  webContents.on('will-navigate', (event) => {
    if (isAppUrl(event.url)) return;
    event.preventDefault();
    openExternal(event.url);
  });
  webContents.on('did-create-window', guardLinks);
}

export function createWindow(): BrowserWindow {
  const window = new BrowserWindow(WINDOW_OPTIONS);
  guardLinks(window);
  return window;
}

export const showSplash = (window: BrowserWindow) => window.loadFile(AppPath.SPLASH);
export const showApp = (window: BrowserWindow) => window.loadURL(WEB_URL);
