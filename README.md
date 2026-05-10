# loopback-mcp

MCP server and CLI for [Loopback](https://loopback.app) — access threads, reminders, media, and Google integrations from Claude Code and other MCP clients.

## Quick Start

### 1. Authenticate

```bash
npx loopback-mcp login
```

This opens a browser for Google OAuth and stores a session token at `~/.loopback/session.json`.

### 2. Add to your MCP client config

**Claude Code** (`~/.claude/claude_desktop_config.json` or project `.mcp.json`):

```json
{
  "mcpServers": {
    "loopback": {
      "command": "npx",
      "args": ["loopback-mcp"]
    }
  }
}
```

**Claude Desktop** (`~/Library/Application Support/Claude/claude_desktop_config.json` on macOS):

```json
{
  "mcpServers": {
    "loopback": {
      "command": "npx",
      "args": ["loopback-mcp"]
    }
  }
}
```

### 3. Use Loopback tools

Once configured, you have access to threads, reminders, media, calendar, Gmail, and Drive tools.

## CLI Commands

```bash
npx loopback-mcp login    # Authenticate (opens browser)
npx loopback-mcp logout   # Revoke session and clear local token
npx loopback-mcp status   # Show current auth status
npx loopback-mcp          # Start stdio MCP server (used by MCP clients)
```

## Available Tools

### Thread tools
| Tool | Description |
|------|-------------|
| `create_thread` | Create a new thread |
| `search_threads` | Search threads by title, notes, or tags |
| `update_thread` | Update thread fields |
| `complete_thread` | Mark a thread done |
| `delete_thread` | Soft-delete a thread |
| `uncomplete_thread` | Reopen a completed thread |
| `snooze_thread` | Hide a thread until a future time |
| `edit_thread_notes` | Edit notes with replace/append/prepend |
| `edit_thread_tags` | Add or remove tags |

### Action-routed tools
| Tool | Actions |
|------|---------|
| `manage_reminders` | create, update, delete, toggle, list |
| `manage_media` | list, delete, set_hero, unset_hero, save_url, save_drive_file, save_bookmark |
| `google_calendar` | list_events, get_event, create_event, update_event, delete_event, list_calendars |
| `google_gmail` | search, read_message, read_thread, send, create_draft, list_labels, get_profile |
| `google_drive` | list_files, search, get_file, create_folder, upload, rename, move, delete, export |

## Claude Code Skill Install

A Claude Code skill file is bundled in the `skills/` directory of this package.

To install:

```bash
# Copy the skill file to your Claude skills directory
cp "$(npm root -g)/loopback-mcp/skills/loopback.md" ~/.claude/skills/loopback.md
```

Or copy manually from the installed package location.

## Token Storage

The session token is stored at `~/.loopback/session.json`. To revoke access:

```bash
npx loopback-mcp logout
```

This calls the Loopback API to revoke the server-side session and deletes the local token file.

## Codex Support

See [codex/README.md](codex/README.md) for status on Codex CLI plugin support.

## Requirements

- Node.js 20 or later
- A Loopback account (sign in at https://loopback.app)

## License

MIT
