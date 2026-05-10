// ---------------------------------------------------------------------------
// Tool proxy tests — DW-3.3, DW-3.4, DW-3.8
// ---------------------------------------------------------------------------

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createToolHandlers, EXPECTED_TOOL_NAMES } from './proxy.js';
import { ApiClient } from '../api-client.js';

// ---------------------------------------------------------------------------
// DW-3.3: all tools registered
// ---------------------------------------------------------------------------

describe('test_DW_3_3_all_tools_registered', () => {
  it('EXPECTED_TOOL_NAMES includes all 14 prism tools', () => {
    const required = [
      // Thread tools (9)
      'create_thread',
      'search_threads',
      'update_thread',
      'complete_thread',
      'delete_thread',
      'uncomplete_thread',
      'edit_thread_notes',
      'edit_thread_tags',
      'snooze_thread',
      // Action-routed tools (5)
      'manage_reminders',
      'manage_media',
      'google_calendar',
      'google_gmail',
      'google_drive',
    ];
    for (const name of required) {
      expect(EXPECTED_TOOL_NAMES).toContain(name);
    }
    expect(EXPECTED_TOOL_NAMES.length).toBe(14);
  });

  it('createToolHandlers returns a handler for every expected tool name', () => {
    const mockClient = {} as ApiClient;
    const handlers = createToolHandlers(mockClient);
    for (const name of EXPECTED_TOOL_NAMES) {
      expect(handlers).toHaveProperty(name);
      expect(typeof handlers[name]).toBe('function');
    }
  });
});

// ---------------------------------------------------------------------------
// DW-3.4: tool calls proxy to loopback-api and return MCP content blocks
// ---------------------------------------------------------------------------

describe('test_DW_3_4_proxy_returns_content_block', () => {
  let mockClient: ApiClient;

  beforeEach(() => {
    mockClient = {
      get: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
      startLogin: vi.fn(),
      logout: vi.fn(),
      baseUrl: 'https://api.example.com',
      token: 'tok',
    } as unknown as ApiClient;
  });

  it('create_thread handler calls POST /threads and wraps result in content block', async () => {
    (mockClient.post as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true, id: 'abc', title: 'Hello' });
    const handlers = createToolHandlers(mockClient);

    const result = await handlers['create_thread']({ title: 'Hello' });

    expect(mockClient.post).toHaveBeenCalledWith('/threads', { title: 'Hello' });
    expect(result).toHaveProperty('content');
    expect(Array.isArray(result.content)).toBe(true);
    expect(result.content[0].type).toBe('text');
    const parsed = JSON.parse(result.content[0].text) as { success: boolean; id: string };
    expect(parsed.success).toBe(true);
    expect(parsed.id).toBe('abc');
  });

  it('search_threads handler calls GET /threads/search with query params', async () => {
    (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true, threads: [] });
    const handlers = createToolHandlers(mockClient);

    await handlers['search_threads']({ query: 'hello', status: 'active' });

    expect(mockClient.get).toHaveBeenCalledWith('/threads/search', { query: 'hello', status: 'active' });
  });

  it('update_thread handler calls PATCH /threads/:id', async () => {
    (mockClient.patch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true });
    const handlers = createToolHandlers(mockClient);

    await handlers['update_thread']({ id: 'thread-1', title: 'New title' });

    expect(mockClient.patch).toHaveBeenCalledWith('/threads/thread-1', { title: 'New title' });
  });

  it('complete_thread handler calls POST /threads/:id/complete', async () => {
    (mockClient.post as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true });
    const handlers = createToolHandlers(mockClient);

    await handlers['complete_thread']({ id: 'thread-1' });

    expect(mockClient.post).toHaveBeenCalledWith('/threads/thread-1/complete', {});
  });

  it('delete_thread handler calls DELETE /threads/:id', async () => {
    (mockClient.delete as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true });
    const handlers = createToolHandlers(mockClient);

    await handlers['delete_thread']({ id: 'thread-1' });

    expect(mockClient.delete).toHaveBeenCalledWith('/threads/thread-1');
  });

  it('uncomplete_thread handler calls POST /threads/:id/uncomplete', async () => {
    (mockClient.post as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true });
    const handlers = createToolHandlers(mockClient);

    await handlers['uncomplete_thread']({ id: 'thread-1' });

    expect(mockClient.post).toHaveBeenCalledWith('/threads/thread-1/uncomplete', {});
  });

  it('snooze_thread handler calls POST /threads/:id/snooze', async () => {
    (mockClient.post as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true });
    const handlers = createToolHandlers(mockClient);

    await handlers['snooze_thread']({ id: 'thread-1', snoozed_until: '2026-06-01T09:00:00Z' });

    expect(mockClient.post).toHaveBeenCalledWith('/threads/thread-1/snooze', { snoozed_until: '2026-06-01T09:00:00Z' });
  });

  it('edit_thread_notes handler calls PATCH /threads/:id/notes', async () => {
    (mockClient.patch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true });
    const handlers = createToolHandlers(mockClient);

    await handlers['edit_thread_notes']({ id: 'thread-1', operation: 'append', text: ' more' });

    expect(mockClient.patch).toHaveBeenCalledWith('/threads/thread-1/notes', { operation: 'append', text: ' more' });
  });

  it('edit_thread_tags handler calls PATCH /threads/:id/tags', async () => {
    (mockClient.patch as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true });
    const handlers = createToolHandlers(mockClient);

    await handlers['edit_thread_tags']({ id: 'thread-1', add: ['urgent'] });

    expect(mockClient.patch).toHaveBeenCalledWith('/threads/thread-1/tags', { add: ['urgent'] });
  });

  it('manage_reminders handler proxies action-routed calls', async () => {
    (mockClient.post as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true, id: 'rem-1' });
    const handlers = createToolHandlers(mockClient);

    await handlers['manage_reminders']({ action: 'create', thread_id: 't1', time: '09:00', timezone: 'UTC' });

    expect(mockClient.post).toHaveBeenCalledWith('/reminders', {
      action: 'create',
      thread_id: 't1',
      time: '09:00',
      timezone: 'UTC',
    });
  });

  it('manage_media list action calls GET /media', async () => {
    (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true, media: [] });
    const handlers = createToolHandlers(mockClient);

    await handlers['manage_media']({ action: 'list', thread_id: 't1' });

    expect(mockClient.get).toHaveBeenCalledWith('/media', { thread_id: 't1' });
  });

  it('manage_media delete action calls DELETE /media/:id', async () => {
    (mockClient.delete as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true });
    const handlers = createToolHandlers(mockClient);

    await handlers['manage_media']({ action: 'delete', media_id: 'm1' });

    expect(mockClient.delete).toHaveBeenCalledWith('/media/m1');
  });

  it('google_calendar handler proxies to /google/calendar/events', async () => {
    (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true, events: [] });
    const handlers = createToolHandlers(mockClient);

    await handlers['google_calendar']({ action: 'list_events' });

    expect(mockClient.get).toHaveBeenCalledWith('/google/calendar/events', expect.any(Object));
  });

  it('google_gmail handler proxies to /google/gmail/messages', async () => {
    (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true, messages: [] });
    const handlers = createToolHandlers(mockClient);

    await handlers['google_gmail']({ action: 'search', query: 'subject:test' });

    expect(mockClient.get).toHaveBeenCalledWith('/google/gmail/messages', expect.any(Object));
  });

  it('google_drive handler proxies to /google/drive/files', async () => {
    (mockClient.get as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ success: true, files: [] });
    const handlers = createToolHandlers(mockClient);

    await handlers['google_drive']({ action: 'list_files' });

    expect(mockClient.get).toHaveBeenCalledWith('/google/drive/files', expect.any(Object));
  });
});

describe('test_DW_3_4_api_error_returns_mcp_error', () => {
  let mockClient: ApiClient;

  beforeEach(() => {
    mockClient = {
      get: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
      startLogin: vi.fn(),
      logout: vi.fn(),
      baseUrl: 'https://api.example.com',
      token: 'tok',
    } as unknown as ApiClient;
  });

  it('returns isError:true when API call throws ApiError', async () => {
    const { ApiError } = await import('../api-client.js');
    (mockClient.get as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new ApiError('Not found', 404),
    );
    const handlers = createToolHandlers(mockClient);

    const result = await handlers['search_threads']({ query: 'test' });

    expect(result.isError).toBe(true);
    expect(result.content[0].type).toBe('text');
    expect(result.content[0].text).toContain('Not found');
  });

  it('returns isError:true when API call throws unexpected error', async () => {
    (mockClient.post as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('ECONNREFUSED'));
    const handlers = createToolHandlers(mockClient);

    const result = await handlers['create_thread']({ title: 'Test' });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('ECONNREFUSED');
  });
});
