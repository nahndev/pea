import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { DataPath } from './paths';

const TOKEN_BYTES = 32;
const OWNER_ONLY_MODE = 0o600;

export interface McpSettings {
  isEnabled: boolean;
  token: string;
}

export function loadMcpSettings(): McpSettings {
  if (existsSync(DataPath.MCP)) return JSON.parse(readFileSync(DataPath.MCP, 'utf8')) as McpSettings;
  return { isEnabled: false, token: randomBytes(TOKEN_BYTES).toString('hex') };
}

export function saveMcpSettings(settings: McpSettings): void {
  const draft = `${DataPath.MCP}.tmp`;
  writeFileSync(draft, JSON.stringify(settings), { mode: OWNER_ONLY_MODE });
  renameSync(draft, DataPath.MCP);
}
