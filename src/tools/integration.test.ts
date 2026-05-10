// ---------------------------------------------------------------------------
// Integration tests: MCP tool handler → ApiClient → (mocked fetch) → MCP content block
//
// These tests exercise the full MCP-side chain using the REAL ApiClient and
// REAL tool handlers with only fetch mocked. This validates the wiring across
// two layers without requiring a live server.
//
// Coverage:
//   DW-5.1  Auth flow end-to-end (login → token used in subsequent request)
//   DW-5.2  One smoke test per tool domain through the full chain
//   DW-5.3  Error propagation: 401/400/404 → isError content block
// ---------------------------------------------------------------------------

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ApiClient } from '../api-client.js';
import { createToolHandlers } from './proxy.js';

// ---------------------------------------------------------------------------
// Fetch mock setup
// ---------------------------------------------------------------------------

const mockFetch = vi.fn();

beforeEach(() => {
  vi.stubGlobal('fetch', mockFetch);
  mockFetch.mockReset();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function makeResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
    text: () => Promise.resolve(JSON.stringify(body)),
  } as unknown as Response;
}

const BASE_URL = 'https://api.loopback.example';
const TOKEN = 'test-session-token-64-chars-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx';

function makeClient(): ApiClient {
  return new ApiClient({ baseUrl: BASE_URL, token: TOKEN });
}

// ---------------------------------------------------------------------------
// DW-5.1: Auth flow end-to-end
// ---------------------------------------------------------------------------

describe('DW-5.1: Auth flow end-to-end', () => {
  it('test_DW_5_1_auth_flow_start_login_returns_auth_url', async () => {
    // startLogin POSTs to /auth/login/google and returns the authUrl
    const client = makeClient();
    const authUrl = 'https://accounts.google.com/o/oauth2/auth?client_id=test&scope=email';
    mockFetch.mockResolvedValueOnce(makeResponse(200, { authUrl }));

    const result = await client.startLogin('http://localhost:54321/callback');

    // Verify the HTTP call was made correctly
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE_URL}/auth/login/google`);
    expect(init.method).toBe('POST');
    const body = JSON.parse(init.body as string) as { redirect_uri: string };
    expect(body.redirect_uri).toBe('http://localhost:54321/callback');

    // Verify the result
    expect(result.authUrl).toBe(authUrl);
    expect(result.authUrl).toContain('accounts.google.com');
  });

  it('test_DW_5_1_auth_flow_token_attached_to_subsequent_requests', async () => {
    // After login, the stored token must be sent as Bearer on subsequent calls
    const client = makeClient();
    mockFetch.mockResolvedValueOnce(makeResponse(200, { threads: [{ id: 'thread-1' }] }));

    const handlers = createToolHandlers(client);
    await handlers['search_threads']({ query: 'inbox' });

    const [, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers['Authorization']).toBe(`Bearer ${TOKEN}`);
  });

  it('test_DW_5_1_auth_flow_logout_calls_api_and_returns_ok', async () => {
    // logout() POSTs to /auth/logout with the Bearer token
    const client = makeClient();
    mockFetch.mockResolvedValueOnce(makeResponse(200, { ok: true }));

    await client.logout();

    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE_URL}/auth/logout`);
    expect(init.method).toBe('POST');
    const headers = init.headers as Record<string, string>;
    expect(headers['Authorization']).toBe(`Bearer ${TOKEN}`);
  });
});

// ---------------------------------------------------------------------------
// DW-5.2: Per-domain smoke tests through the full MCP → ApiClient → fetch chain
// ---------------------------------------------------------------------------

describe('DW-5.2: Threads tool through full MCP → API chain', () => {
  it('test_DW_5_2_threads_create_tool_through_full_chain', async () => {
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(201, { id: 'thread-abc', title: 'My thread' }));

    const result = await handlers['create_thread']({ title: 'My thread', notes: 'some notes' });

    // Verify MCP content block shape
    expect(result).not.toHaveProperty('isError');
    expect(Array.isArray(result.content)).toBe(true);
    expect(result.content[0].type).toBe('text');

    // Verify parsed result
    const parsed = JSON.parse(result.content[0].text) as { id: string; title: string };
    expect(parsed.id).toBe('thread-abc');
    expect(parsed.title).toBe('My thread');

    // Verify the HTTP call
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE_URL}/threads`);
    expect(init.method).toBe('POST');
    const body = JSON.parse(init.body as string) as { title: string; notes: string };
    expect(body.title).toBe('My thread');
    expect(body.notes).toBe('some notes');
  });

  it('test_DW_5_2_threads_search_tool_through_full_chain', async () => {
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(200, { threads: [] }));

    const result = await handlers['search_threads']({ query: 'project', status: 'active' });

    expect(result.content[0].type).toBe('text');
    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/threads/search');
    expect(url).toContain('query=project');
    expect(url).toContain('status=active');
  });
});

describe('DW-5.2: Reminders tool through full MCP → API chain', () => {
  it('test_DW_5_2_reminders_manage_tool_create_through_full_chain', async () => {
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(201, { id: 'rem-1', next_fire_at: null }));

    const result = await handlers['manage_reminders']({
      action: 'create',
      thread_id: 'thread-1',
      time: '09:00',
      timezone: 'America/New_York',
    });

    expect(result).not.toHaveProperty('isError');
    const parsed = JSON.parse(result.content[0].text) as { id: string };
    expect(parsed.id).toBe('rem-1');

    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE_URL}/reminders`);
    expect(init.method).toBe('POST');
  });

  it('test_DW_5_2_reminders_manage_tool_list_through_full_chain', async () => {
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(200, { reminders: [] }));

    const result = await handlers['manage_reminders']({ action: 'list', thread_id: 'thread-1' });

    expect(result).not.toHaveProperty('isError');
    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/reminders');
    expect(url).toContain('thread_id=thread-1');
  });
});

describe('DW-5.2: Media tool through full MCP → API chain', () => {
  it('test_DW_5_2_media_manage_tool_list_through_full_chain', async () => {
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(200, { media: [{ id: 'media-1' }] }));

    const result = await handlers['manage_media']({ action: 'list', thread_id: 'thread-1' });

    expect(result).not.toHaveProperty('isError');
    const parsed = JSON.parse(result.content[0].text) as { media: unknown[] };
    expect(Array.isArray(parsed.media)).toBe(true);

    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/media');
    expect(url).toContain('thread_id=thread-1');
  });

  it('test_DW_5_2_media_manage_tool_save_url_through_full_chain', async () => {
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(201, { id: 'media-2', type: 'file', external_uri: 'https://example.com/img.jpg' }));

    const result = await handlers['manage_media']({
      action: 'save_url',
      thread_id: 'thread-1',
      url: 'https://example.com/img.jpg',
    });

    expect(result).not.toHaveProperty('isError');
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE_URL}/media/save-url`);
    expect(init.method).toBe('POST');
  });
});

describe('DW-5.2: Google Calendar tool through full MCP → API chain', () => {
  it('test_DW_5_2_google_calendar_tool_list_events_through_full_chain', async () => {
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(200, { events: [{ id: 'event-1', summary: 'Team meeting' }] }));

    const result = await handlers['google_calendar']({
      action: 'list_events',
      account: 'user@example.com',
    });

    expect(result).not.toHaveProperty('isError');
    const parsed = JSON.parse(result.content[0].text) as { events: unknown[] };
    expect(Array.isArray(parsed.events)).toBe(true);
    expect(parsed.events).toHaveLength(1);

    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/google/calendar/events');
    expect(url).toContain('account_email=user%40example.com');
  });

  it('test_DW_5_2_google_calendar_tool_create_event_through_full_chain', async () => {
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(201, { event: { id: 'event-2' } }));

    const result = await handlers['google_calendar']({
      action: 'create_event',
      summary: 'New meeting',
      start: '2026-06-01T10:00:00Z',
      end: '2026-06-01T11:00:00Z',
    });

    expect(result).not.toHaveProperty('isError');
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE_URL}/google/calendar/events`);
    expect(init.method).toBe('POST');
  });
});

describe('DW-5.2: Google Gmail tool through full MCP → API chain', () => {
  it('test_DW_5_2_google_gmail_tool_search_through_full_chain', async () => {
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(200, { messages: [] }));

    const result = await handlers['google_gmail']({
      action: 'search',
      query: 'subject:invoice',
    });

    expect(result).not.toHaveProperty('isError');
    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/google/gmail/messages');
    expect(url).toContain('query=subject%3Ainvoice');
  });

  it('test_DW_5_2_google_gmail_tool_send_through_full_chain', async () => {
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(201, { messageId: 'msg-1', threadId: 'thread-1' }));

    const result = await handlers['google_gmail']({
      action: 'send',
      to: ['recipient@example.com'],
      subject: 'Hello',
      body: 'World',
    });

    expect(result).not.toHaveProperty('isError');
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE_URL}/google/gmail/messages`);
    expect(init.method).toBe('POST');
  });
});

describe('DW-5.2: Google Drive tool through full MCP → API chain', () => {
  it('test_DW_5_2_google_drive_tool_list_files_through_full_chain', async () => {
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(200, { files: [{ id: 'file-1', name: 'report.pdf' }] }));

    const result = await handlers['google_drive']({ action: 'list_files' });

    expect(result).not.toHaveProperty('isError');
    const parsed = JSON.parse(result.content[0].text) as { files: unknown[] };
    expect(Array.isArray(parsed.files)).toBe(true);

    const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/google/drive/files');
  });

  it('test_DW_5_2_google_drive_tool_upload_through_full_chain', async () => {
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(201, { file: { id: 'file-2', name: 'doc.txt' } }));

    const result = await handlers['google_drive']({
      action: 'upload',
      name: 'doc.txt',
      content: 'Hello world',
    });

    expect(result).not.toHaveProperty('isError');
    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(`${BASE_URL}/google/drive/files`);
    expect(init.method).toBe('POST');
  });
});

// ---------------------------------------------------------------------------
// DW-5.3: Error propagation through full chain
// ---------------------------------------------------------------------------

describe('DW-5.3: Error propagation through full MCP → API chain', () => {
  it('test_DW_5_3_expired_token_propagates_as_401_error_content', async () => {
    // API returns 401 (expired/invalid token) → ApiClient throws ApiError(401)
    // → tool handler catches it → returns isError:true with status in message
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(401, { error: 'Unauthorized' }));

    const result = await handlers['search_threads']({ query: 'test' });

    expect(result.isError).toBe(true);
    expect(result.content[0].type).toBe('text');
    expect(result.content[0].text).toContain('401');
  });

  it('test_DW_5_3_invalid_params_propagates_as_400_error_content', async () => {
    // API returns 400 (bad request / validation error) → propagates as isError
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(400, { error: 'Validation error' }));

    const result = await handlers['create_thread']({ title: '' });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('400');
  });

  it('test_DW_5_3_missing_resource_propagates_as_404_error_content', async () => {
    // API returns 404 (resource not found) → propagates as isError
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(404, { error: 'Thread not found' }));

    const result = await handlers['delete_thread']({ id: 'nonexistent-id' });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('404');
  });

  it('test_DW_5_3_network_error_propagates_as_error_content', async () => {
    // Network failure (ECONNREFUSED) → propagates as isError
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockRejectedValueOnce(new Error('ECONNREFUSED'));

    const result = await handlers['search_threads']({ query: 'test' });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('ECONNREFUSED');
  });

  it('test_DW_5_3_401_on_logout_propagates_as_error', async () => {
    // Expired token on logout: API returns 401 → ApiClient throws ApiError
    // The message comes from the response body error field; status is on the error object
    const { ApiError } = await import('../api-client.js');
    const client = makeClient();
    mockFetch.mockResolvedValueOnce(makeResponse(401, { error: 'Unauthorized' }));

    try {
      await client.logout();
      expect.fail('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).status).toBe(401);
    }
  });

  it('test_DW_5_3_400_on_reminder_create_propagates_as_error_content', async () => {
    // Missing required reminder field: API returns 400
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(400, { error: 'Missing required field: timezone' }));

    const result = await handlers['manage_reminders']({
      action: 'create',
      thread_id: 'thread-1',
      time: '09:00',
      // missing timezone
    });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('400');
  });

  it('test_DW_5_3_404_on_media_delete_propagates_as_error_content', async () => {
    // Deleting nonexistent media: API returns 404
    const client = makeClient();
    const handlers = createToolHandlers(client);
    mockFetch.mockResolvedValueOnce(makeResponse(404, { error: 'Media not found' }));

    const result = await handlers['manage_media']({ action: 'delete', media_id: 'nonexistent' });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain('404');
  });
});
