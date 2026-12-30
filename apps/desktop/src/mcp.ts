import { app, clipboard, dialog } from 'electron';
import type { Server } from 'node:http';
import { MCP_SERVER_NAME } from './mcp.constants';
import { startMcpServer } from './mcp-server';
import { loadMcpSettings, saveMcpSettings } from './mcp-settings';
import { AppPath, DataPath } from './paths';

const quote = (value: string) => `'${value.replaceAll("'", "'\\''")}'`;

/** AI access of the app: off until the user turns it on */
export class Mcp {
  private server?: Server;

  isEnabled = () => loadMcpSettings().isEnabled;

  async start(): Promise<void> {
    const { isEnabled, token } = loadMcpSettings();
    if (isEnabled && !this.server) this.server = await startMcpServer(token);
  }

  stop(): void {
    this.server?.close();
    this.server?.closeAllConnections();
    this.server = undefined;
  }

  /** Returns whether AI access is on */
  async toggle(isEnabled: boolean): Promise<boolean> {
    if (isEnabled && !(await this.confirm())) return false;
    saveMcpSettings({ ...loadMcpSettings(), isEnabled });
    if (isEnabled) await this.start();
    else this.stop();
    return isEnabled;
  }

  copyClaudeCommand(): void {
    const [command, bridge, settings] = this.command().map(quote);
    clipboard.writeText(
      `claude mcp add ${MCP_SERVER_NAME} --scope user --env ELECTRON_RUN_AS_NODE=1 -- ${command} ${bridge} ${settings}`,
    );
  }

  copyConfig(): void {
    const [command, ...args] = this.command();
    const server = { command, args, env: { ELECTRON_RUN_AS_NODE: '1' } };
    clipboard.writeText(JSON.stringify({ mcpServers: { [MCP_SERVER_NAME]: server } }, null, 2));
  }

  /** The app itself runs the bridge, so Node.js is not needed */
  private command = () => [app.getPath('exe'), AppPath.MCP_BRIDGE, DataPath.MCP];

  private async confirm(): Promise<boolean> {
    const { response } = await dialog.showMessageBox({
      type: 'question',
      message: 'Allow AI tools to use Pea?',
      detail:
        'AI tools you connect on this computer can read and change your data as the signed-in user, and see the Pea window. Deleting always asks you first.\n\nWhat they read is sent to the AI service you use.',
      buttons: ['Allow', 'Cancel'],
      defaultId: 0,
      cancelId: 1,
    });
    return response === 0;
  }
}
