// ---------------------------------------------------------------------------
// API client tests — DW-3.4, DW-3.8
// ---------------------------------------------------------------------------

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ApiClient, ApiError } from './api-client.js';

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

// ---------------------------------------------------------------------------
// Constructor
// ---------------------------------------------------------------------------

describe('ApiClient constructor', () => {
  it('stores baseUrl and token', () => {
    const client = new ApiClient({ baseUrl: 'https://api.example.com', token: 'tok123' });
    expect(client.baseUrl).toBe('https://api.example.com');
    expect(client.token).toBe('tok123');
  });

  it('trims trailing slash from baseUrl', () => {
    const client = new ApiClient({ baseUrl: 'https://api.example.com/', token: 'tok' });
    expect(client.baseUrl).toBe('https://api.example.com');
  });
});

// ---------------------------------------------------------------------------
// DW-3.4: tool calls proxy to loopback-api and return results
// ---------------------------------------------------------------------------

describe('test_DW_3_4_proxy_returns_content_block', () => {
  it('sends Authorization header on every request', async () => {
    const client = new ApiClient({ baseUrl: 'https://api.example.com', token: 'mytoken' });
    mockFetch.mockResolvedValueOnce(makeResponse(200, { success: true, threads: [] }));

    await client.get('/threads/search', { query: 'hello' });

    const call = mockFetch.mock.calls[0];
    const headers = call[1].headers as Record<string, string>;
    expect(headers['Authorization']).toBe('Bearer mytoken');
  });

  it('GET request encodes query params in URL', async () => {
    const client = new ApiClient({ baseUrl: 'https://api.example.com', token: 'tok' });
    mockFetch.mockResolvedValueOnce(makeResponse(200, { success: true, threads: [] }));

    await client.get('/threads/search', { query: 'hello world', status: 'active' });

    const url = mockFetch.mock.calls[0][0] as string;
    expect(url).toContain('/threads/search?');
    expect(url).toContain('query=hello+world');
    expect(url).toContain('status=active');
  });

  it('POST request sends JSON body', async () => {
    const client = new ApiClient({ baseUrl: 'https://api.example.com', token: 'tok' });
    mockFetch.mockResolvedValueOnce(makeResponse(200, { success: true, id: 'abc' }));

    await client.post('/threads', { title: 'My thread' });

    const call = mockFetch.mock.calls[0];
    expect(call[1].method).toBe('POST');
    expect(call[1].body).toBe(JSON.stringify({ title: 'My thread' }));
    const headers = call[1].headers as Record<string, string>;
    expect(headers['Content-Type']).toBe('application/json');
  });

  it('PATCH request sends JSON body', async () => {
    const client = new ApiClient({ baseUrl: 'https://api.example.com', token: 'tok' });
    mockFetch.mockResolvedValueOnce(makeResponse(200, { success: true }));

    await client.patch('/threads/123', { title: 'Updated' });

    const call = mockFetch.mock.calls[0];
    expect(call[1].method).toBe('PATCH');
    expect(JSON.parse(call[1].body as string)).toEqual({ title: 'Updated' });
  });

  it('DELETE request uses DELETE method', async () => {
    const client = new ApiClient({ baseUrl: 'https://api.example.com', token: 'tok' });
    mockFetch.mockResolvedValueOnce(makeResponse(200, { success: true }));

    await client.delete('/threads/123');

    expect(mockFetch.mock.calls[0][1].method).toBe('DELETE');
  });

  it('returns parsed JSON on success', async () => {
    const client = new ApiClient({ baseUrl: 'https://api.example.com', token: 'tok' });
    const payload = { success: true, id: 'thread-1', title: 'Hello' };
    mockFetch.mockResolvedValueOnce(makeResponse(200, payload));

    const result = await client.post('/threads', { title: 'Hello' });
    expect(result).toEqual(payload);
  });
});

describe('test_DW_3_4_api_error_returns_mcp_error', () => {
  it('throws ApiError on non-2xx response', async () => {
    const client = new ApiClient({ baseUrl: 'https://api.example.com', token: 'tok' });
    mockFetch.mockResolvedValueOnce(makeResponse(401, { error: 'Unauthorized' }));

    await expect(client.get('/auth/me')).rejects.toThrow(ApiError);
  });

  it('ApiError includes status code', async () => {
    const client = new ApiClient({ baseUrl: 'https://api.example.com', token: 'tok' });
    mockFetch.mockResolvedValueOnce(makeResponse(404, { error: 'Not found' }));

    try {
      await client.get('/threads/999');
      expect.fail('should have thrown');
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      expect((err as ApiError).status).toBe(404);
    }
  });

  it('ApiError message comes from response body error field', async () => {
    const client = new ApiClient({ baseUrl: 'https://api.example.com', token: 'tok' });
    mockFetch.mockResolvedValueOnce(makeResponse(400, { error: 'Missing required field' }));

    try {
      await client.post('/threads', {});
      expect.fail('should have thrown');
    } catch (err) {
      expect((err as ApiError).message).toContain('Missing required field');
    }
  });

  it('ApiError handles non-JSON error responses gracefully', async () => {
    const client = new ApiClient({ baseUrl: 'https://api.example.com', token: 'tok' });
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: () => Promise.reject(new Error('not json')),
      text: () => Promise.resolve('Internal Server Error'),
    } as unknown as Response);

    await expect(client.get('/health')).rejects.toThrow(ApiError);
  });

  it('throws on network failure', async () => {
    const client = new ApiClient({ baseUrl: 'https://api.example.com', token: 'tok' });
    mockFetch.mockRejectedValueOnce(new Error('ECONNREFUSED'));

    await expect(client.get('/threads/search', { query: 'x' })).rejects.toThrow('ECONNREFUSED');
  });
});

// ---------------------------------------------------------------------------
// DW-3.8: API client covers auth endpoints
// ---------------------------------------------------------------------------

describe('test_DW_3_8_api_client_auth_methods', () => {
  it('startLogin POSTs to /auth/login/google with redirect_uri', async () => {
    const client = new ApiClient({ baseUrl: 'https://api.example.com', token: '' });
    mockFetch.mockResolvedValueOnce(makeResponse(200, { authUrl: 'https://accounts.google.com/...' }));

    const result = await client.startLogin('http://localhost:3333/callback');

    const call = mockFetch.mock.calls[0];
    expect(call[0]).toBe('https://api.example.com/auth/login/google');
    expect(call[1].method).toBe('POST');
    expect(JSON.parse(call[1].body as string)).toEqual({ redirect_uri: 'http://localhost:3333/callback' });
    expect(result.authUrl).toMatch(/^https:\/\//);
  });

  it('logout POSTs to /auth/logout with Bearer token', async () => {
    const client = new ApiClient({ baseUrl: 'https://api.example.com', token: 'mytoken' });
    mockFetch.mockResolvedValueOnce(makeResponse(200, { ok: true }));

    await client.logout();

    const call = mockFetch.mock.calls[0];
    expect(call[0]).toBe('https://api.example.com/auth/logout');
    expect(call[1].method).toBe('POST');
    const headers = call[1].headers as Record<string, string>;
    expect(headers['Authorization']).toBe('Bearer mytoken');
  });
});
