---
description: "Loopback workflow guidance — how to effectively use threads, reminders, media, and Google tools. Load this skill when the user mentions threads, tasks, reminders, loopback, notes, schedule management, or wants to interact with their personal organization system. Also trigger when the user refers to 'my threads', 'my reminders', 'my calendar', or similar possessive references to personal data."
---

# Working with Loopback

Loopback is the user's personal organization system. You have access to their threads (tasks/notes), reminders, media attachments, and connected Google accounts (Calendar, Gmail, Drive).

## Key principles

**Search before creating.** Always `search_threads` before `create_thread` to avoid duplicates. The user may already have a thread for what they're asking about.

**Threads are the backbone.** Everything attaches to a thread — reminders, media, notes. When the user asks for a reminder or wants to save something, find or create the right thread first.

**Tags organize, search discovers.** Tags use `#prefix` format (e.g. `#work #urgent`). Use `edit_thread_tags` to add/remove. Search with the `tags` filter for precise filtering.

## Tool chaining patterns

**"Remind me about X"** → search_threads (find X) → manage_reminders (action: create, with thread_id). Reminders always need: `time` (HH:MM 24h), `timezone` (IANA, e.g. "America/Chicago"). For recurring: add `day_of_week` array (0=Sun..6=Sat).

**"Save this URL to my thread"** → search_threads (find the thread) → manage_media (action: save_url or save_bookmark, with thread_id + url).

**"What's on my calendar?"** → google_calendar (action: list_events). Default calendar is "primary". Always include `timeMin` and `timeMax` in ISO 8601.

**"Check my email for X"** → google_gmail (action: search, query: "X"). Gmail search uses Google's query syntax: `from:`, `subject:`, `is:unread`, `newer_than:2d`, etc.

**"Find that file"** → google_drive (action: search, query: "name contains 'X'"). Drive search uses the files.list `q` parameter syntax.

## Gotchas

- **Google tools require a connected account.** If a Google tool fails with "No Google account connected", tell the user to connect one in the Loopback app's Settings.
- **Deadlines and times are ISO 8601.** Always use full timestamps: `2026-05-15T17:00:00Z`. Never use relative dates in API calls.
- **Reminders need timezone.** The user's timezone isn't automatic — always ask or infer from context. Use IANA format (e.g. `America/New_York`).
- **Thread notes support diff-style editing.** Use `edit_thread_notes` with `operation: replace` for precise edits (finds old_string, replaces with new_string). Use `append`/`prepend` to add text.
- **Soft deletes.** `delete_thread` soft-deletes (sets deleted_at). The thread still exists. `search_threads` with `status: deleted` finds deleted threads.
- **Snooze hides threads.** `snooze_thread` sets `snoozed_until` — the thread disappears from active view until that time.
- **Multiple Google accounts.** If the user has multiple Google accounts connected, Google tools need the `account` param (email address) to disambiguate. With a single account, it auto-selects.
