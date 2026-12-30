import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { DataPath } from './paths';

const SECRET_BYTES = 32;
const OWNER_ONLY_MODE = 0o600;

export interface Secrets {
  databasePassword: string;
  /** Encrypts saved platform tokens: losing it loses them */
  secretKey: string;
}

/** Created on the first run; an unreadable file throws instead of being replaced */
export function loadSecrets(): Secrets {
  if (existsSync(DataPath.SECRETS)) return JSON.parse(readFileSync(DataPath.SECRETS, 'utf8')) as Secrets;
  const secrets: Secrets = {
    databasePassword: randomBytes(SECRET_BYTES).toString('hex'),
    secretKey: randomBytes(SECRET_BYTES).toString('base64'),
  };
  const draft = `${DataPath.SECRETS}.tmp`;
  writeFileSync(draft, JSON.stringify(secrets), { mode: OWNER_ONLY_MODE });
  renameSync(draft, DataPath.SECRETS);
  return secrets;
}
