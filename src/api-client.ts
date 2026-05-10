// ---------------------------------------------------------------------------
// ApiClient — thin HTTP client for the loopback-api REST API
//
// Barricade: All HTTP concerns live here. Tool handlers import ApiClient and
// call typed methods. ApiError is thrown on non-2xx; tool handlers catch it
// and return MCP error content (never re-throw).
//
// Each method maps to a REST endpoint group:
//   get()        → GET requests with query params
//   post()       → POST requests with JSON body
//   patch()      → PATCH requests with JSON body
//   delete()     → DELETE requests (no body)
//   startLogin() → POST /auth/login/google
//   logout()     → POST /auth/logout
// ---------------------------------------------------------------------------

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export interface ApiClientOptions {
  baseUrl: string;
  token: string;
}

export class ApiClient {
  readonly baseUrl: string;
  readonly token: string;

  constructor({ baseUrl, token }: ApiClientOptions) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.token = token;
  }

  // ---------------------------------------------------------------------------
  // Private helpers
  // ---------------------------------------------------------------------------

  private authHeaders(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.token}`,
      'Content-Type': 'application/json',
    };
  }

  private async handleResponse(response: Response): Promise<unknown> {
    if (response.ok) {
      return response.json();
    }

    let message = `HTTP ${response.status}`;
    try {
      const body = await response.json() as { error?: string };
      if (body.error) message = body.error;
    } catch {
      try {
        const text = await response.text();
        if (text) message = text;
      } catch {
        // leave default message
      }
    }

    throw new ApiError(message, response.status);
  }

  // ---------------------------------------------------------------------------
  // Public request methods
  // ---------------------------------------------------------------------------

  async get(path: string, params?: Record<string, unknown>): Promise<unknown> {
    let url = `${this.baseUrl}${path}`;
    if (params && Object.keys(params).length > 0) {
      const qs = new URLSearchParams();
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            for (const item of value) {
              qs.append(key, String(item));
            }
          } else {
            qs.set(key, String(value));
          }
        }
      }
      url = `${url}?${qs.toString()}`;
    }

    const response = await fetch(url, {
      method: 'GET',
      headers: this.authHeaders(),
    });

    return this.handleResponse(response);
  }

  async post(path: string, body: Record<string, unknown>): Promise<unknown> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: 'POST',
      headers: this.authHeaders(),
      body: JSON.stringify(body),
    });

    return this.handleResponse(response);
  }

  async patch(path: string, body: Record<string, unknown>): Promise<unknown> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: 'PATCH',
      headers: this.authHeaders(),
      body: JSON.stringify(body),
    });

    return this.handleResponse(response);
  }

  async delete(path: string): Promise<unknown> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      method: 'DELETE',
      headers: this.authHeaders(),
    });

    return this.handleResponse(response);
  }

  // ---------------------------------------------------------------------------
  // Auth-specific methods (do not require a token for startLogin)
  // ---------------------------------------------------------------------------

  async startLogin(redirectUri: string): Promise<{ authUrl: string }> {
    const response = await fetch(`${this.baseUrl}/auth/login/google`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ redirect_uri: redirectUri }),
    });

    return this.handleResponse(response) as Promise<{ authUrl: string }>;
  }

  async logout(): Promise<void> {
    const response = await fetch(`${this.baseUrl}/auth/logout`, {
      method: 'POST',
      headers: this.authHeaders(),
    });

    await this.handleResponse(response);
  }
}
