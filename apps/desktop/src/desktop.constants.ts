export const LOCAL_HOST = '127.0.0.1';
/** Fixed: cookies and local storage belong to this origin */
export const WEB_PORT = 43110;
/** Fixed: written in the web build, see scripts/build-app.mjs */
export const API_PORT = 43111;
export const WEB_URL = `http://${LOCAL_HOST}:${WEB_PORT}`;
export const API_URL = `http://${LOCAL_HOST}:${API_PORT}`;
export const API_HEALTH_URL = `${API_URL}/rest/health`;

export const DATABASE_NAME = 'pea';
export const DATABASE_USER = 'pea';

export const START_TIMEOUT_MS = 60_000;
export const STOP_TIMEOUT_MS = 10_000;
export const POLL_INTERVAL_MS = 200;

export const DesktopError = {
  PORT_IN_USE: 'PORT_IN_USE',
  DATABASE_FAILED: 'DATABASE_FAILED',
  MIGRATION_FAILED: 'MIGRATION_FAILED',
  SEED_FAILED: 'SEED_FAILED',
  START_TIMEOUT: 'START_TIMEOUT',
  SERVICE_STOPPED: 'SERVICE_STOPPED',
  UNKNOWN: 'UNKNOWN',
} as const;
export type DesktopError = (typeof DesktopError)[keyof typeof DesktopError];

export const DesktopErrorMessage: Record<DesktopError, string> = {
  PORT_IN_USE: 'Another program uses a port Pea needs.',
  DATABASE_FAILED: 'The database could not start.',
  MIGRATION_FAILED: 'The database could not be updated.',
  SEED_FAILED: 'The first data could not be created.',
  START_TIMEOUT: 'Pea took too long to start.',
  SERVICE_STOPPED: 'A part of Pea stopped unexpectedly.',
  UNKNOWN: 'Pea could not start.',
};
