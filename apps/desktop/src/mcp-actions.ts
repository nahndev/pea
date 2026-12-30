import { AnalysisSchema, SESSION_COOKIE } from '@tomato/constants';
import type { CallToolResult, Tool } from '@modelcontextprotocol/sdk/types.js';
import { BrowserWindow, dialog, session } from 'electron';
import { openAsBlob } from 'node:fs';
import { basename, isAbsolute } from 'node:path';
import { API_URL, WEB_URL } from './desktop.constants';
import { LOG_FILE_FIELD, McpError, McpErrorMessage } from './mcp.constants';
import { API_TOOLS, type ApiTool } from './mcp-tools';
import { type OpenApiDocument, toInputSchema, toRequest } from './open-api';
import { createWindow } from './window';

type Input = Record<string, unknown>;

class McpException extends Error {
  constructor(readonly code: McpError) {
    super(`${code}: ${McpErrorMessage[code]}`);
  }
}

const text = (value: string, isError = false): CallToolResult => ({ content: [{ type: 'text', text: value }], isError });

let openApi: Promise<OpenApiDocument> | undefined;
const loadOpenApi = () =>
  (openApi ??= fetch(`${API_URL}/rest/docs-json`)
    .then((response) => response.json() as Promise<OpenApiDocument>)
    .catch((error: unknown) => {
      openApi = undefined;
      throw error;
    }));

/** Acts as the user signed in in the window; signing out stops the AI */
async function callApi(method: string, path: string, body?: Input | FormData): Promise<Response> {
  const [cookie] = await session.defaultSession.cookies.get({ url: WEB_URL, name: SESSION_COOKIE });
  if (!cookie) throw new McpException(McpError.NOT_SIGNED_IN);
  const isForm = body instanceof FormData;
  const response = await fetch(API_URL + path, {
    method,
    headers: { cookie: `${SESSION_COOKIE}=${cookie.value}`, ...(body && !isForm && { 'content-type': 'application/json' }) },
    body: isForm ? body : body && JSON.stringify(body),
  });
  if (response.status === 401) throw new McpException(McpError.NOT_SIGNED_IN);
  return response;
}

const toResult = async (response: Response) => text((await response.text()) || 'Done', !response.ok);

const appWindow = () => BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0];

async function confirmDelete(tool: ApiTool, path: string): Promise<void> {
  const response = await callApi('GET', path);
  const target = response.ok ? ((await response.json()) as { name?: string; title?: string }) : {};
  const options = {
    type: 'warning' as const,
    message: `An AI tool wants to delete “${target.name ?? target.title ?? path}”.`,
    detail: `${tool.name}\nThis cannot be undone.`,
    buttons: ['Refuse', 'Delete'],
    defaultId: 0,
    cancelId: 0,
  };
  const window = appWindow();
  const answer = await (window ? dialog.showMessageBox(window, options) : dialog.showMessageBox(options));
  if (answer.response !== 1) throw new McpException(McpError.REFUSED_BY_USER);
}

async function callApiTool(tool: ApiTool, input: Input): Promise<CallToolResult> {
  const { path, body } = toRequest(await loadOpenApi(), tool, input);
  if (tool.method === 'DELETE') await confirmDelete(tool, path);
  return toResult(await callApi(tool.method, path, body));
}

async function createAnalysis({ filePath, schema, ...fields }: Input): Promise<CallToolResult> {
  const path = String(filePath);
  const file = isAbsolute(path) ? await openAsBlob(path).catch(() => undefined) : undefined;
  if (!file) throw new McpException(McpError.FILE_NOT_READABLE);
  const form = new FormData();
  for (const [name, value] of Object.entries({ ...fields, schema })) if (value !== undefined) form.set(name, String(value));
  form.set(LOG_FILE_FIELD[schema as AnalysisSchema] ?? LOG_FILE_FIELD.API, file, basename(path));
  return toResult(await callApi('POST', '/rest/analyses', form));
}

async function openPage({ path }: Input): Promise<CallToolResult> {
  const url = URL.canParse(String(path), WEB_URL) ? new URL(String(path), WEB_URL) : undefined;
  if (!String(path).startsWith('/') || url?.origin !== WEB_URL) throw new McpException(McpError.INVALID_PATH);
  const window = appWindow() ?? createWindow();
  await window.loadURL(url.href);
  window.show();
  return describePage(window);
}

const describePage = (window: BrowserWindow) =>
  text(JSON.stringify({ title: window.getTitle(), path: window.webContents.getURL().replace(WEB_URL, '') }));

async function captureWindow(): Promise<CallToolResult> {
  const window = appWindow();
  if (!window) return text('No Pea window is open. Call open_page first.', true);
  const image = await window.webContents.capturePage();
  return {
    content: [
      ...describePage(window).content,
      { type: 'image', mimeType: 'image/jpeg', data: image.resize({ width: Math.min(image.getSize().width, 1280) }).toJPEG(80).toString('base64') },
    ],
  };
}

interface AppTool {
  tool: Tool;
  run: (input: Input) => Promise<CallToolResult>;
}

const APP_TOOLS: AppTool[] = [
  {
    tool: {
      name: 'create_analysis',
      description: 'Analyse a log file of this computer for a repository, created when missing. An add-on (list_add_ons) reads other log formats.',
      inputSchema: {
        type: 'object',
        properties: {
          repo: { type: 'string', description: 'Repository name' },
          schema: { type: 'string', enum: Object.values(AnalysisSchema) },
          title: { type: 'string' },
          filePath: { type: 'string', description: 'Absolute path of the log file' },
          addOn: { type: 'string', description: 'Add-on id' },
        },
        required: ['repo', 'schema', 'title', 'filePath'],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false, destructiveHint: false },
    },
    run: createAnalysis,
  },
  {
    tool: {
      name: 'open_page',
      description:
        'Show a page in the Pea window. Pages: /, /repos, /repos/<slug>, /analyses/<id>/issues, /analyses/<id>/issues/<issueId>, /analyses/<id>/metrics, /rules, /rules/<id>, /conditions, /metrics, /charts, /resources, /jobs, /jobs/<id>, /jobs/histories/<id>, /todos.',
      inputSchema: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'], additionalProperties: false },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
    },
    run: openPage,
  },
  {
    tool: {
      name: 'capture_window',
      description: 'Get the page the Pea window shows and a picture of it.',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      annotations: { readOnlyHint: true },
    },
    run: captureWindow,
  },
];

export async function listTools(): Promise<Tool[]> {
  const document = await loadOpenApi();
  return [
    ...API_TOOLS.map((tool) => ({
      name: tool.name,
      description: tool.description,
      inputSchema: toInputSchema(document, tool),
      annotations: { readOnlyHint: tool.method === 'GET', destructiveHint: tool.method === 'DELETE' },
    })),
    ...APP_TOOLS.map(({ tool }) => tool),
  ];
}

export async function callTool(name: string, input: Input): Promise<CallToolResult> {
  try {
    const appTool = APP_TOOLS.find(({ tool }) => tool.name === name);
    if (appTool) return await appTool.run(input);
    const apiTool = API_TOOLS.find((tool) => tool.name === name);
    if (!apiTool) throw new McpException(McpError.UNKNOWN_TOOL);
    return await callApiTool(apiTool, input);
  } catch (error) {
    if (error instanceof McpException) return text(error.message, true);
    console.error(error);
    return text(`${McpError.FAILED}: ${McpErrorMessage.FAILED} ${error instanceof Error ? error.message : ''}`, true);
  }
}
