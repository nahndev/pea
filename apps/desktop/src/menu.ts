import { Menu } from 'electron';
import type { Mcp } from './mcp';

export function createMenu(mcp: Mcp, onError: (error: unknown) => void): void {
  const render = () => {
    const isEnabled = mcp.isEnabled();
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([
        ...(process.platform === 'darwin' ? [{ role: 'appMenu' as const }] : []),
        { role: 'fileMenu' },
        { role: 'editMenu' },
        { role: 'viewMenu' },
        {
          label: 'AI',
          submenu: [
            {
              label: 'Allow AI Access (MCP)',
              type: 'checkbox',
              checked: isEnabled,
              click: () => void mcp.toggle(!isEnabled).catch(onError).finally(render),
            },
            { type: 'separator' },
            { label: 'Copy Claude Code Command', enabled: isEnabled, click: () => mcp.copyClaudeCommand() },
            { label: 'Copy MCP Config (JSON)', enabled: isEnabled, click: () => mcp.copyConfig() },
          ],
        },
        { role: 'windowMenu' },
      ]),
    );
  };
  render();
}
