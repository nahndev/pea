import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { app } from 'electron';
import { createHash, timingSafeEqual } from 'node:crypto';
import { createServer, type IncomingMessage, type Server as HttpServer, type ServerResponse } from 'node:http';
import { DesktopError, LOCAL_HOST } from './desktop.constants';
import { DesktopException } from './desktop-exception';
import { MCP_INSTRUCTIONS, MCP_MAX_BODY_BYTES, MCP_PATH, MCP_PORT, MCP_SERVER_NAME } from './mcp.constants';
import { callTool, listTools } from './mcp-actions';

const hash = (value: string) => createHash('sha256').update(value).digest();

const isAllowed = ({ headers }: IncomingMessage, token: string) =>
  // A web page always sends its origin: none may call this server
  !headers.origin &&
  headers.host === `${LOCAL_HOST}:${MCP_PORT}` &&
  timingSafeEqual(hash(headers.authorization ?? ''), hash(`Bearer ${token}`));

async function readBody(request: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MCP_MAX_BODY_BYTES) throw new RangeError();
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

function createMcpServer(): Server {
  const server = new Server(
    { name: MCP_SERVER_NAME, version: app.getVersion() },
    { capabilities: { tools: {} }, instructions: MCP_INSTRUCTIONS },
  );
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: await listTools() }));
  server.setRequestHandler(CallToolRequestSchema, ({ params }) => callTool(params.name, params.arguments ?? {}));
  return server;
}

async function handle(request: IncomingMessage, response: ServerResponse, token: string): Promise<void> {
  const reject = (status: number) => void response.writeHead(status).end();
  if (!isAllowed(request, token)) return reject(401);
  if (request.url !== MCP_PATH) return reject(404);
  // No session: nothing to stream or to close
  if (request.method !== 'POST') return reject(405);
  let body: unknown;
  try {
    body = await readBody(request);
  } catch (error) {
    return reject(error instanceof RangeError ? 413 : 400);
  }
  const server = createMcpServer();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  response.on('close', () => void server.close());
  await server.connect(transport);
  await transport.handleRequest(request, response, body);
}

export function startMcpServer(token: string): Promise<HttpServer> {
  const server = createServer((request, response) => {
    handle(request, response, token).catch((error: unknown) => {
      console.error(error);
      if (response.headersSent) response.end();
      else response.writeHead(500).end();
    });
  });
  // A deletion waits for the answer of the user
  server.requestTimeout = 0;
  return new Promise((resolve, reject) => {
    server.once('error', (cause) => reject(new DesktopException(DesktopError.PORT_IN_USE, String(MCP_PORT), { cause })));
    server.listen(MCP_PORT, LOCAL_HOST, () => resolve(server));
  });
}
