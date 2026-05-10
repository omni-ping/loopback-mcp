# Loopback Skill for Claude Code

Access threads, reminders, media, and Google integrations from Claude Code.

## What Loopback gives you

- **Threads** — tasks, notes, meetings, anything with context and history
- **Reminders** — recurring or one-off notifications, tied to threads
- **Media** — save URLs, bookmarks, and Drive files to threads
- **Google Calendar, Gmail, Drive** — manage your Google workspace

## Available tools

### Thread tools
- `create_thread` — Create a new thread
- `search_threads` — Search threads by title, notes, or tags
- `update_thread` — Update thread fields
- `complete_thread` — Mark a thread done
- `delete_thread` — Soft-delete a thread
- `uncomplete_thread` — Reopen a completed thread
- `snooze_thread` — Hide a thread until a future time
- `edit_thread_notes` — Edit notes with replace/append/prepend operations
- `edit_thread_tags` — Add or remove tags

### Reminder tool
- `manage_reminders` — Create, update, delete, toggle, or list reminders

### Media tool
- `manage_media` — List, delete, set/unset hero, save URLs, Drive files, bookmarks

### Google tools
- `google_calendar` — List, get, create, update, delete events and list calendars
- `google_gmail` — Search, read, send, draft emails
- `google_drive` — Browse, search, upload, rename, move, delete, export files

## Setup

See the main README for MCP server configuration.
