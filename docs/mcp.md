# MCP: let AI tools use Pea

The desktop app has an MCP server. AI tools on the same computer (Claude Code, Claude Desktop, Cursor...) can read the analyses and act in the app.

## Connect

1. Open Pea and sign in.
2. Menu **AI → Allow AI Access (MCP)**. It is off by default.
3. Connect the AI tool:
   - Claude Code: **AI → Copy Claude Code Command**, then run it in a terminal.
   - Others: **AI → Copy MCP Config (JSON)**, then add it to the config of the tool (Claude Desktop: `claude_desktop_config.json`).

Connect again when the app moves to another folder: the config holds its path.

## What the AI can do

| Area | Tools |
| --- | --- |
| Repositories | list, get, create, rename, delete |
| Analyses | list, get, create from a log file, run again, delete, metric trend |
| Issues | list, get, change the status |
| Rules, metrics, conditions | list, change; create rules and conditions |
| Resources, jobs | list, create, change, delete; run a job, read its runs |
| Todos | list, create, change |
| Window | open a page, take a picture of the window |

Users, groups, passwords and third-party platforms (Jira) have no tool.

## Security

- The server listens on `127.0.0.1:43112` only, needs the token of `mcp.json` (data folder, readable by its owner only), and refuses calls from web pages.
- The AI acts as the user signed in in the window, with their permissions. Signing out stops it.
- Every deletion opens a dialog in Pea; it runs only when the user accepts.
- What the AI reads (log content included) goes to the AI service behind the tool.

## How it works

`AI tool → stdio → mcp-bridge.js → http://127.0.0.1:43112/mcp → app → /rest/*`

- `mcp-bridge.ts`: started by the AI tool with the app itself as Node.js.
- `mcp-tools.ts`: the api routes served as tools. The input of a tool comes from the OpenAPI document (`/rest/docs-json`), so it follows the DTOs. To add a route, add a line there.
- `mcp-actions.ts`: tools without a route (log file upload, window) and the deletion dialog.
