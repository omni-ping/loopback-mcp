# loopback-mcp

Claude Code plugin for [Loopback](https://loopback.app) — access threads, reminders, media, Google Calendar, Gmail, and Drive from Claude Code.

## Install

```bash
claude plugin add omni-ping/loopback-mcp
```

Then run the setup command:

```
/loopback:setup
```

This installs dependencies, builds the MCP server, and walks you through Google Sign-In.

## Commands

| Command | What it does |
|---------|-------------|
| `/loopback:setup` | Install deps, build, and authenticate |
| `/loopback:login` | Re-authenticate (opens browser for Google OAuth) |
| `/loopback:logout` | Revoke session and clear local token |
| `/loopback` | Load workflow guidance for using Loopback tools |

## Available Tools

Once set up, these MCP tools are available in any Claude Code session:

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

## Token Storage

Session token is stored at `~/.loopback/session.json`. Run `/loopback:logout` to revoke.

## Requirements

- Node.js 20+
- A Loopback account (sign in at https://loopback.app)

## License

MIT
