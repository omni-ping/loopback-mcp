#!/usr/bin/env node
// ---------------------------------------------------------------------------
// loopback-mcp CLI
//
// Commands:
//   login    — open browser for OAuth, store session token locally
//   logout   — revoke session, clear local token
//   status   — show current auth status
//   (none)   — start stdio MCP server
//
// Auth flow (login):
//   1. Find an available random port on localhost
//   2. Start a temporary HTTP server at http://localhost:<port>/callback
//   3. Call POST /auth/login/google with redirect_uri = that localhost URL
//   4. Open the returned authUrl in the system browser
//   5. The API's OAuth callback redirects to localhost?token=<session_token>
//   6. The local server captures the token, saves it, shuts down
// ---------------------------------------------------------------------------
import * as http from 'node:http';
import * as net from 'node:net';
import { ApiClient } from './api-client.js';
import { loadToken, saveToken, clearToken, getTokenStoragePath } from './auth.js';
const API_BASE_URL = process.env['LOOPBACK_API_URL'] ?? 'https://api.loopback.app';
// ---------------------------------------------------------------------------
// Find a free port
// ---------------------------------------------------------------------------
function findFreePort() {
    return new Promise((resolve, reject) => {
        const server = net.createServer();
        server.unref();
        server.on('error', reject);
        server.listen(0, '127.0.0.1', () => {
            const address = server.address();
            server.close(() => {
                if (address && typeof address === 'object') {
                    resolve(address.port);
                }
                else {
                    reject(new Error('Could not determine port'));
                }
            });
        });
    });
}
// ---------------------------------------------------------------------------
// Wait for the OAuth callback on localhost and capture the token
// ---------------------------------------------------------------------------
function waitForToken(port, timeoutMs = 120_000) {
    return new Promise((resolve, reject) => {
        let resolved = false;
        const timer = setTimeout(() => {
            if (!resolved) {
                resolved = true;
                server.close();
                reject(new Error('Login timed out after 2 minutes. Please try again.'));
            }
        }, timeoutMs);
        const server = http.createServer((req, res) => {
            if (!req.url) {
                res.writeHead(400);
                res.end('Bad request');
                return;
            }
            const url = new URL(req.url, `http://localhost:${port}`);
            const token = url.searchParams.get('token');
            const error = url.searchParams.get('error');
            if (error) {
                res.writeHead(200, { 'Content-Type': 'text/html' });
                res.end('<html><body><h2>Login failed.</h2><p>You can close this tab.</p></body></html>');
                if (!resolved) {
                    resolved = true;
                    clearTimeout(timer);
                    server.close();
                    reject(new Error(`OAuth error: ${error}`));
                }
                return;
            }
            if (token) {
                res.writeHead(200, { 'Content-Type': 'text/html' });
                res.end('<html><body><h2>Login successful!</h2><p>You can close this tab and return to the terminal.</p></body></html>');
                if (!resolved) {
                    resolved = true;
                    clearTimeout(timer);
                    server.close();
                    resolve(token);
                }
                return;
            }
            res.writeHead(400);
            res.end('Missing token parameter');
        });
        server.listen(port, '127.0.0.1');
        server.on('error', (err) => {
            if (!resolved) {
                resolved = true;
                clearTimeout(timer);
                reject(err);
            }
        });
    });
}
// ---------------------------------------------------------------------------
// login command
// ---------------------------------------------------------------------------
async function login() {
    const port = await findFreePort();
    const redirectUri = `http://localhost:${port}/callback`;
    // Use no-token client for login initiation
    const client = new ApiClient({ baseUrl: API_BASE_URL, token: '' });
    let authUrl;
    try {
        const result = await client.startLogin(redirectUri);
        authUrl = result.authUrl;
    }
    catch (err) {
        process.stderr.write(`loopback-mcp: Failed to start login: ${err instanceof Error ? err.message : String(err)}\n`);
        process.exit(1);
    }
    process.stdout.write('Opening browser for login...\n');
    process.stdout.write(`If the browser does not open, visit:\n  ${authUrl}\n\n`);
    // Dynamically import open (ESM-only package)
    const { default: open } = await import('open');
    await open(authUrl).catch(() => {
        // Non-fatal — user can open manually
    });
    process.stdout.write('Waiting for authentication (timeout: 2 minutes)...\n');
    let token;
    try {
        token = await waitForToken(port);
    }
    catch (err) {
        process.stderr.write(`loopback-mcp: Login failed: ${err instanceof Error ? err.message : String(err)}\n`);
        process.exit(1);
    }
    saveToken(token, getTokenStoragePath());
    process.stdout.write('Login successful. Session stored.\n');
}
// ---------------------------------------------------------------------------
// logout command
// ---------------------------------------------------------------------------
async function logout() {
    const token = loadToken(getTokenStoragePath());
    if (!token) {
        process.stdout.write('loopback-mcp: Not logged in.\n');
        return;
    }
    const client = new ApiClient({ baseUrl: API_BASE_URL, token });
    try {
        await client.logout();
    }
    catch (err) {
        // Log but continue — still clear local token even if API call fails
        process.stderr.write(`loopback-mcp: Warning: failed to revoke server session: ${err instanceof Error ? err.message : String(err)}\n`);
    }
    clearToken(getTokenStoragePath());
    process.stdout.write('Logged out. Session cleared.\n');
}
// ---------------------------------------------------------------------------
// status command
// ---------------------------------------------------------------------------
function status() {
    const token = loadToken(getTokenStoragePath());
    if (token) {
        process.stdout.write(`loopback-mcp: Authenticated. Token stored at ${getTokenStoragePath()}\n`);
    }
    else {
        process.stdout.write(`loopback-mcp: Not authenticated. Run "npx loopback-mcp login" to sign in.\n`);
    }
}
// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------
async function main() {
    const command = process.argv[2];
    if (command === 'login') {
        await login();
    }
    else if (command === 'logout') {
        await logout();
    }
    else if (command === 'status') {
        status();
    }
    else if (!command) {
        // No command — start MCP server
        const { startServer } = await import('./server.js');
        await startServer();
    }
    else {
        process.stderr.write(`loopback-mcp: Unknown command "${command}"\n`);
        process.stderr.write('Usage: npx loopback-mcp [login|logout|status]\n');
        process.exit(1);
    }
}
main().catch((err) => {
    process.stderr.write(`loopback-mcp: Fatal error: ${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
});
//# sourceMappingURL=cli.js.map