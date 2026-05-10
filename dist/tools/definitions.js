// ---------------------------------------------------------------------------
// MCP tool definitions — name, description, and inputSchema for all 14 tools
//
// These definitions are registered with the MCP SDK Server. Each tool name
// mirrors prism's tool surface exactly so that skills/prompts written for
// prism work unchanged with loopback-mcp.
//
// Tool schemas use JSON Schema (not Zod) because the MCP SDK expects plain
// JSON Schema objects for tool definitions.
// ---------------------------------------------------------------------------
export const toolDefinitions = [
    // -------------------------------------------------------------------------
    // Thread tools (9)
    // -------------------------------------------------------------------------
    {
        name: 'create_thread',
        description: 'Create a new thread (task, note, reminder, meeting, etc.) for the user.',
        inputSchema: {
            type: 'object',
            properties: {
                title: { type: 'string', description: 'Thread title' },
                notes: { type: 'string', description: 'Additional notes or context' },
                deadline: { type: 'string', description: 'ISO 8601 deadline (e.g. "2026-03-15T17:00:00Z")' },
                tags: { type: 'string', description: 'Space-separated tags with # prefix (e.g. "#travel #family")' },
                parent_id: { type: 'string', description: 'UUID of the parent thread for subtasks' },
            },
            required: ['title'],
        },
    },
    {
        name: 'search_threads',
        description: "Search the user's threads by title, notes, or tags. Returns up to 20 results. Defaults to active threads only.",
        inputSchema: {
            type: 'object',
            properties: {
                query: { type: 'string', description: 'Search text to match against title, notes, and tags' },
                tags: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Tag names to filter by (without # prefix, e.g. ["travel", "family"]). All tags must match (AND logic).',
                },
                status: {
                    type: 'string',
                    enum: ['active', 'completed', 'deleted'],
                    description: 'Filter by thread lifecycle status. Omit to search active threads only.',
                },
                has_deadline: { type: 'boolean', description: 'Filter to threads with (true) or without (false) a deadline' },
            },
            required: ['query'],
        },
    },
    {
        name: 'update_thread',
        description: 'Update fields on an existing thread. Only include fields you want to change. Pass null to clear deadline or parent_id.',
        inputSchema: {
            type: 'object',
            properties: {
                id: { type: 'string', description: 'Thread UUID to update' },
                title: { type: 'string', description: 'New title' },
                notes: { type: 'string', description: 'New notes' },
                tags: { type: 'string', description: 'New tags (space-separated with # prefix)' },
                is_pinned: { type: 'boolean', description: 'Pin or unpin the thread' },
                muted_until: { type: ['string', 'null'], description: 'ISO 8601 timestamp to mute until, or null to unmute' },
                deadline: { type: ['string', 'null'], description: 'ISO 8601 deadline timestamp, or null to remove deadline' },
                parent_id: { type: ['string', 'null'], description: 'UUID of the parent thread, or null to remove parent' },
            },
            required: ['id'],
        },
    },
    {
        name: 'complete_thread',
        description: 'Mark a thread as done by setting its completed_at timestamp.',
        inputSchema: {
            type: 'object',
            properties: {
                id: { type: 'string', description: 'Thread UUID to complete' },
            },
            required: ['id'],
        },
    },
    {
        name: 'delete_thread',
        description: 'Soft-delete a thread by setting its deleted_at timestamp. The thread is hidden from the list but not permanently removed.',
        inputSchema: {
            type: 'object',
            properties: {
                id: { type: 'string', description: 'Thread UUID to delete' },
            },
            required: ['id'],
        },
    },
    {
        name: 'uncomplete_thread',
        description: 'Mark a completed thread as active again by clearing its completed_at timestamp.',
        inputSchema: {
            type: 'object',
            properties: {
                id: { type: 'string', description: 'Thread UUID to uncomplete' },
            },
            required: ['id'],
        },
    },
    {
        name: 'snooze_thread',
        description: 'Hide a thread from the list until a specified time by setting snoozed_until. Use an ISO 8601 timestamp.',
        inputSchema: {
            type: 'object',
            properties: {
                id: { type: 'string', description: 'Thread UUID to snooze' },
                snoozed_until: { type: 'string', description: 'ISO 8601 timestamp when the thread should reappear (e.g. "2026-03-20T09:00:00Z")' },
            },
            required: ['id', 'snoozed_until'],
        },
    },
    {
        name: 'edit_thread_notes',
        description: "Edit a thread's notes using diff operations. Use replace for substring edits, append/prepend to add text.",
        inputSchema: {
            type: 'object',
            properties: {
                id: { type: 'string', description: 'Thread UUID' },
                operation: { type: 'string', enum: ['replace', 'append', 'prepend'], description: 'Edit operation' },
                old_string: { type: 'string', description: 'Text to find (required for replace)' },
                new_string: { type: 'string', description: 'Replacement text (required for replace)' },
                text: { type: 'string', description: 'Text to add (required for append/prepend)' },
                replace_all: { type: 'boolean', description: 'Replace all occurrences of old_string (default: false)' },
            },
            required: ['id', 'operation'],
        },
    },
    {
        name: 'edit_thread_tags',
        description: 'Add or remove tags on a thread. Tags use # prefix and are space-separated.',
        inputSchema: {
            type: 'object',
            properties: {
                id: { type: 'string', description: 'Thread UUID' },
                add: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Tags to add (with or without # prefix, e.g. ["urgent", "travel"])',
                },
                remove: {
                    type: 'array',
                    items: { type: 'string' },
                    description: 'Tags to remove (with or without # prefix, e.g. ["draft"])',
                },
            },
            required: ['id'],
        },
    },
    // -------------------------------------------------------------------------
    // Action-routed tools (5)
    // -------------------------------------------------------------------------
    {
        name: 'manage_reminders',
        description: 'Manage reminders for a thread. Actions: create, update, delete, toggle, list.',
        inputSchema: {
            type: 'object',
            properties: {
                action: { type: 'string', enum: ['create', 'update', 'delete', 'toggle', 'list'], description: 'Which reminder operation to perform' },
                thread_id: { type: 'string', description: 'Thread UUID — required for create and list' },
                reminder_id: { type: 'string', description: 'Reminder UUID — required for update, delete, toggle' },
                time: { type: 'string', description: 'Time of day in 24h format "HH:MM" — required for create' },
                timezone: { type: 'string', description: 'IANA timezone string (e.g. "America/Los_Angeles") — required for create' },
                day_of_week: {
                    type: 'array',
                    items: { type: 'number' },
                    nullable: true,
                    description: 'Array of weekday ints (0=Sun..6=Sat) for recurring reminders. Null or omit for a one-off reminder.',
                },
                lead_in_days: { type: 'number', nullable: true, description: 'Days before thread deadline to fire. Thread must have a deadline.' },
                message: { type: 'string', nullable: true, description: 'Custom notification body. Null uses the thread title.' },
                specific_date: { type: 'string', nullable: true, description: 'ISO 8601 date for one-off reminders (e.g. "2026-03-20").' },
                enabled: { type: 'boolean', description: 'Whether the reminder is active (default true for create)' },
                escalation_pattern: {
                    type: 'array',
                    items: { type: 'number' },
                    nullable: true,
                    description: 'Minute intervals for escalation reminders, e.g. [15,30,60,60].',
                },
                time_sensitive: { type: 'boolean', description: 'When true, uses iOS Time Sensitive interruption level.' },
            },
            required: ['action'],
        },
    },
    {
        name: 'manage_media',
        description: 'Manage media attached to threads. Actions: list, delete, set_hero, unset_hero, save_url, save_drive_file, save_bookmark.',
        inputSchema: {
            type: 'object',
            properties: {
                action: {
                    type: 'string',
                    enum: ['list', 'delete', 'set_hero', 'unset_hero', 'save_url', 'save_drive_file', 'save_bookmark'],
                    description: 'Which media operation to perform',
                },
                thread_id: { type: 'string', description: 'Thread UUID — required for list, save_url, save_drive_file, save_bookmark' },
                conversation_id: { type: 'string', description: 'Conversation UUID — alternative to thread_id for list/save actions' },
                media_id: { type: 'string', description: 'Media UUID — required for delete, set_hero, unset_hero' },
                url: { type: 'string', description: 'URL to save — required for save_url and save_bookmark' },
                type: { type: 'string', enum: ['image', 'video', 'file', 'bookmark'], description: 'Override media type for save_url' },
                title: { type: 'string', description: 'Title for save_bookmark' },
                drive_file_id: { type: 'string', description: 'Google Drive file ID — required for save_drive_file' },
                drive_file_name: { type: 'string', description: 'File name — required for save_drive_file' },
                mime_type: { type: 'string', description: 'MIME type — required for save_drive_file' },
            },
            required: ['action'],
        },
    },
    {
        name: 'google_calendar',
        description: 'Google Calendar — manage events and calendars. Actions: list_events, get_event, create_event, update_event, delete_event, list_calendars.',
        inputSchema: {
            type: 'object',
            properties: {
                action: {
                    type: 'string',
                    enum: ['list_events', 'get_event', 'create_event', 'update_event', 'delete_event', 'list_calendars'],
                    description: 'Which calendar operation to perform',
                },
                account: { type: 'string', description: 'Email of the Google account to use (required when multiple accounts connected)' },
                calendarId: { type: 'string', description: 'Calendar ID (default: "primary")' },
                eventId: { type: 'string', description: 'Event ID — required for get_event, update_event, delete_event' },
                summary: { type: 'string', description: 'Event title — required for create_event' },
                start: { type: 'string', description: 'ISO 8601 start datetime — required for create_event' },
                end: { type: 'string', description: 'ISO 8601 end datetime — required for create_event' },
                description: { type: 'string', description: 'Event description / notes' },
                location: { type: 'string', description: 'Event location string' },
                attendees: { type: 'array', items: { type: 'string' }, description: 'Email addresses to invite as attendees' },
                timeZone: { type: 'string', description: 'IANA timezone for start/end (e.g. "America/New_York")' },
                timeMin: { type: 'string', description: 'ISO 8601 lower bound for list_events (default: now)' },
                timeMax: { type: 'string', description: 'ISO 8601 upper bound for list_events' },
                maxResults: { type: 'number', description: 'Max number of events to return for list_events (default: 10)' },
            },
            required: ['action'],
        },
    },
    {
        name: 'google_gmail',
        description: 'Gmail — search, read, send, and draft emails. Actions: search, read_message, read_thread, send, create_draft, list_labels, get_profile.',
        inputSchema: {
            type: 'object',
            properties: {
                action: {
                    type: 'string',
                    enum: ['search', 'read_message', 'read_thread', 'send', 'create_draft', 'list_labels', 'get_profile'],
                    description: 'Which Gmail operation to perform',
                },
                account: { type: 'string', description: 'Email of the Google account to use (required when multiple accounts connected)' },
                query: { type: 'string', description: 'Gmail search query (e.g. "from:alex subject:budget") — required for search' },
                messageId: { type: 'string', description: 'Message ID — required for read_message' },
                threadId: { type: 'string', description: 'Thread ID — required for read_thread; also used for reply threading in send/create_draft' },
                to: { type: 'array', items: { type: 'string' }, description: 'Recipient email addresses — required for send and create_draft' },
                subject: { type: 'string', description: 'Email subject — required for send and create_draft' },
                body: { type: 'string', description: 'Email body (plain text) — required for send and create_draft' },
                cc: { type: 'array', items: { type: 'string' }, description: 'CC email addresses' },
                maxResults: { type: 'number', description: 'Max messages to return for search (default: 10)' },
            },
            required: ['action'],
        },
    },
    {
        name: 'google_drive',
        description: 'Google Drive — manage files and folders. Actions: list_files, search, get_file, create_folder, upload, rename, move, delete, export.',
        inputSchema: {
            type: 'object',
            properties: {
                action: {
                    type: 'string',
                    enum: ['list_files', 'search', 'get_file', 'create_folder', 'upload', 'rename', 'move', 'delete', 'export'],
                    description: 'Which Drive operation to perform',
                },
                account: { type: 'string', description: 'Email of the Google account to use (required when multiple accounts connected)' },
                fileId: { type: 'string', description: 'File or folder ID — required for get_file, rename, move, delete, export' },
                folderId: { type: 'string', description: 'Parent folder ID for list_files, create_folder, upload (default: root); destination for move' },
                query: { type: 'string', description: 'Full-text search query — required for search' },
                name: { type: 'string', description: 'File or folder name — required for create_folder, upload, rename' },
                content: { type: 'string', description: 'File content as text — required for upload' },
                mimeType: { type: 'string', description: 'MIME type for upload or export' },
                pageSize: { type: 'number', description: 'Max files to return for list_files (default: 20)' },
            },
            required: ['action'],
        },
    },
];
//# sourceMappingURL=definitions.js.map