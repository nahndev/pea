// Started by AI tools: passes MCP messages from stdio to the running app
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import type { JSONRPCMessage } from '@modelcontextprotocol/sdk/types.js';
import { readFileSync } from 'node:fs';
import { LOCAL_HOST } from './desktop.constants';
import { MCP_PATH, MCP_PORT, McpError, McpErrorMessage } from './mcp.constants';
import type { McpSettings } from './mcp-settings';

const INTERNAL_ERROR = -32603;
const [, , settingsPath] = process.argv;

async function send(message: JSONRPCMessage): Promise<JSONRPCMessage | undefined> {
  // Read each time: the app may start after this program
  const { token } = JSON.parse(readFileSync(settingsPath, 'utf8')) as McpSettings;
  const response = await fetch(`http://${LOCAL_HOST}:${MCP_PORT}${MCP_PATH}`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify(message),
  });
  if (!response.ok) throw new Error(String(response.status));
  const body = await response.text();
  return body ? (JSON.parse(body) as JSONRPCMessage) : undefined;
}

const stdio = new StdioServerTransport();
stdio.onmessage = (message) => {
  void send(message)
    .catch((): JSONRPCMessage | undefined =>
      'id' in message && 'method' in message
        ? { jsonrpc: '2.0', id: message.id, error: { code: INTERNAL_ERROR, message: McpErrorMessage[McpError.APP_NOT_REACHABLE] } }
        : undefined,
    )
    .then((answer) => answer && stdio.send(answer));
};
await stdio.start();
