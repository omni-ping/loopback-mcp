// ---------------------------------------------------------------------------
// Tool proxy — maps MCP tool calls to loopback-api REST endpoints
//
// Each handler in createToolHandlers() corresponds to one MCP tool name.
// Handlers call ApiClient methods and wrap results in MCP content blocks.
//
// Error strategy (barricade at the tool handler level):
//   - ApiError: return isError:true with the API error message
//   - Any other error: return isError:true with the error message
//   - Never throw from a tool handler — MCP expects a content block, not an exception
//
// This module is pure routing. No business logic lives here.
// ---------------------------------------------------------------------------

import { ApiClient, ApiError } from '../api-client.js';

// ---------------------------------------------------------------------------
// MCP content block types
// ---------------------------------------------------------------------------

interface TextContent {
  type: 'text';
  text: string;
}

interface ToolResult {
  content: TextContent[];
  isError?: boolean;
}

// ---------------------------------------------------------------------------
// Tool surface — these are the 14 tools mirroring prism's tool surface
// ---------------------------------------------------------------------------

export const EXPECTED_TOOL_NAMES: string[] = [
  // Thread tools (individual pattern, matching prism threads.ts)
  'create_thread',
  'search_threads',
  'update_thread',
  'complete_thread',
  'delete_thread',
  'uncomplete_thread',
  'edit_thread_notes',
  'edit_thread_tags',
  'snooze_thread',
  // Action-routed tools (matching prism's action-routed pattern)
  'manage_reminders',
  'manage_media',
  'google_calendar',
  'google_gmail',
  'google_drive',
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function ok(data: unknown): ToolResult {
  return {
    content: [{ type: 'text', text: JSON.stringify(data) }],
  };
}

function fail(message: string): ToolResult {
  return {
    isError: true,
    content: [{ type: 'text', text: message }],
  };
}

async function wrap(fn: () => Promise<unknown>): Promise<ToolResult> {
  try {
    const result = await fn();
    return ok(result);
  } catch (err) {
    if (err instanceof ApiError) {
      return fail(`API error ${err.status}: ${err.message}`);
    }
    return fail(err instanceof Error ? err.message : String(err));
  }
}

// ---------------------------------------------------------------------------
// Handler type
// ---------------------------------------------------------------------------

type Params = Record<string, unknown>;
type Handler = (params: Params) => Promise<ToolResult>;
type HandlerMap = Record<string, Handler>;

// ---------------------------------------------------------------------------
// createToolHandlers — factory
// ---------------------------------------------------------------------------

export function createToolHandlers(client: ApiClient): HandlerMap {
  return {
    // -------------------------------------------------------------------------
    // Thread tools
    // -------------------------------------------------------------------------

    create_thread: (p) =>
      wrap(() => client.post('/threads', {
        title: p.title,
        ...(p.notes !== undefined && { notes: p.notes }),
        ...(p.deadline !== undefined && { deadline: p.deadline }),
        ...(p.tags !== undefined && { tags: p.tags }),
        ...(p.parent_id !== undefined && { parent_id: p.parent_id }),
      })),

    search_threads: (p) =>
      wrap(() => client.get('/threads/search', {
        query: p.query,
        ...(p.tags !== undefined && { tags: p.tags }),
        ...(p.status !== undefined && { status: p.status }),
        ...(p.has_deadline !== undefined && { has_deadline: p.has_deadline }),
      })),

    update_thread: (p) => {
      const { id, ...rest } = p;
      return wrap(() => client.patch(`/threads/${id as string}`, rest as Record<string, unknown>));
    },

    complete_thread: (p) =>
      wrap(() => client.post(`/threads/${p.id as string}/complete`, {})),

    delete_thread: (p) =>
      wrap(() => client.delete(`/threads/${p.id as string}`)),

    uncomplete_thread: (p) =>
      wrap(() => client.post(`/threads/${p.id as string}/uncomplete`, {})),

    snooze_thread: (p) =>
      wrap(() => client.post(`/threads/${p.id as string}/snooze`, {
        snoozed_until: p.snoozed_until,
      })),

    edit_thread_notes: (p) => {
      const { id, ...rest } = p;
      return wrap(() => client.patch(`/threads/${id as string}/notes`, rest as Record<string, unknown>));
    },

    edit_thread_tags: (p) => {
      const { id, ...rest } = p;
      return wrap(() => client.patch(`/threads/${id as string}/tags`, rest as Record<string, unknown>));
    },

    // -------------------------------------------------------------------------
    // Reminders (action-routed)
    // The REST API accepts the full params object and routes internally.
    // -------------------------------------------------------------------------

    manage_reminders: (p) => {
      const { action } = p;
      if (action === 'list') {
        return wrap(() => client.get('/reminders', { thread_id: p.thread_id }));
      }
      if (action === 'delete') {
        return wrap(() => client.delete(`/reminders/${p.reminder_id as string}`));
      }
      if (action === 'toggle') {
        return wrap(() => client.post(`/reminders/${p.reminder_id as string}/toggle`, {}));
      }
      if (action === 'update') {
        const { reminder_id, action: _a, ...rest } = p;
        return wrap(() => client.patch(`/reminders/${reminder_id as string}`, rest as Record<string, unknown>));
      }
      // create — pass full params including action for the REST API
      return wrap(() => client.post('/reminders', p as Record<string, unknown>));
    },

    // -------------------------------------------------------------------------
    // Media (action-routed)
    // -------------------------------------------------------------------------

    manage_media: (p) => {
      const { action } = p;
      if (action === 'list') {
        return wrap(() => client.get('/media', {
          ...(p.thread_id !== undefined && { thread_id: p.thread_id }),
          ...(p.conversation_id !== undefined && { conversation_id: p.conversation_id }),
        }));
      }
      if (action === 'delete') {
        return wrap(() => client.delete(`/media/${p.media_id as string}`));
      }
      if (action === 'set_hero') {
        return wrap(() => client.post(`/media/${p.media_id as string}/hero`, {}));
      }
      if (action === 'unset_hero') {
        return wrap(() => client.delete(`/media/${p.media_id as string}/hero`));
      }
      if (action === 'save_drive_file') {
        const { action: _a, ...rest } = p;
        return wrap(() => client.post('/media/save-drive-file', rest as Record<string, unknown>));
      }
      if (action === 'save_bookmark') {
        const { action: _a, ...rest } = p;
        return wrap(() => client.post('/media/save-bookmark', rest as Record<string, unknown>));
      }
      // save_url (default)
      const { action: _a, ...rest } = p;
      return wrap(() => client.post('/media/save-url', rest as Record<string, unknown>));
    },

    // -------------------------------------------------------------------------
    // Google Calendar (action-routed)
    // -------------------------------------------------------------------------

    google_calendar: (p) => {
      const { action, account, calendarId, eventId, ...rest } = p;
      const accountParam = account !== undefined ? { account_email: account } : {};

      if (action === 'list_events') {
        return wrap(() => client.get('/google/calendar/events', { ...accountParam, ...rest }));
      }
      if (action === 'get_event') {
        return wrap(() => client.get(`/google/calendar/events/${eventId as string}`, accountParam));
      }
      if (action === 'create_event') {
        return wrap(() => client.post('/google/calendar/events', {
          ...accountParam,
          calendarId: calendarId ?? 'primary',
          ...rest,
        }));
      }
      if (action === 'update_event') {
        return wrap(() => client.patch(`/google/calendar/events/${eventId as string}`, {
          ...accountParam,
          ...rest,
        }));
      }
      if (action === 'delete_event') {
        return wrap(() => client.delete(
          `/google/calendar/events/${eventId as string}${account ? `?account_email=${account}` : ''}`,
        ));
      }
      // list_calendars
      return wrap(() => client.get('/google/calendar/calendars', accountParam));
    },

    // -------------------------------------------------------------------------
    // Google Gmail (action-routed)
    // -------------------------------------------------------------------------

    google_gmail: (p) => {
      const { action, account, messageId, threadId, ...rest } = p;
      const accountParam = account !== undefined ? { account_email: account } : {};

      if (action === 'search') {
        return wrap(() => client.get('/google/gmail/messages', { ...accountParam, ...rest }));
      }
      if (action === 'read_message') {
        return wrap(() => client.get(`/google/gmail/messages/${messageId as string}`, accountParam));
      }
      if (action === 'read_thread') {
        return wrap(() => client.get(`/google/gmail/threads/${threadId as string}`, accountParam));
      }
      if (action === 'list_labels') {
        return wrap(() => client.get('/google/gmail/labels', accountParam));
      }
      if (action === 'get_profile') {
        return wrap(() => client.get('/google/gmail/profile', accountParam));
      }
      if (action === 'create_draft') {
        return wrap(() => client.post('/google/gmail/drafts', { ...accountParam, threadId, ...rest }));
      }
      // send
      return wrap(() => client.post('/google/gmail/messages', { ...accountParam, threadId, ...rest }));
    },

    // -------------------------------------------------------------------------
    // Google Drive (action-routed)
    // -------------------------------------------------------------------------

    google_drive: (p) => {
      const { action, account, fileId, folderId, ...rest } = p;
      const accountParam = account !== undefined ? { account_email: account } : {};

      if (action === 'list_files') {
        return wrap(() => client.get('/google/drive/files', { ...accountParam, folderId, ...rest }));
      }
      if (action === 'search') {
        return wrap(() => client.get('/google/drive/search', { ...accountParam, ...rest }));
      }
      if (action === 'get_file') {
        return wrap(() => client.get(`/google/drive/files/${fileId as string}`, accountParam));
      }
      if (action === 'create_folder') {
        return wrap(() => client.post('/google/drive/folders', { ...accountParam, folderId, ...rest }));
      }
      if (action === 'upload') {
        return wrap(() => client.post('/google/drive/files', { ...accountParam, folderId, ...rest }));
      }
      if (action === 'rename') {
        return wrap(() => client.patch(`/google/drive/files/${fileId as string}/name`, { ...accountParam, ...rest }));
      }
      if (action === 'move') {
        return wrap(() => client.patch(`/google/drive/files/${fileId as string}/parent`, { ...accountParam, folderId, ...rest }));
      }
      if (action === 'delete') {
        return wrap(() => client.delete(`/google/drive/files/${fileId as string}`));
      }
      // export
      return wrap(() => client.get(`/google/drive/files/${fileId as string}/export`, { ...accountParam, ...rest }));
    },
  };
}
