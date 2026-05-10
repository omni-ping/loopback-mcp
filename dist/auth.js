// ---------------------------------------------------------------------------
// Auth — token storage utilities for ~/.loopback/session.json
//
// Barricade: All file I/O for auth tokens lives here. loadToken() returns null
// on any error (malformed JSON, missing field, missing file) rather than throwing,
// because the caller needs to decide what to do (prompt user to login, etc.).
//
// saveToken() and clearToken() throw on unexpected errors — those are
// programming/environment errors, not anticipated user-facing errors.
// ---------------------------------------------------------------------------
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
const DEFAULT_STORAGE_PATH = path.join(os.homedir(), '.loopback', 'session.json');
export function getTokenStoragePath() {
    return DEFAULT_STORAGE_PATH;
}
/**
 * Load the session token from disk.
 * Returns null if the file does not exist, is malformed, or has no token field.
 * Never throws — callers check for null and prompt login.
 */
export function loadToken(filePath = DEFAULT_STORAGE_PATH) {
    try {
        const contents = fs.readFileSync(filePath, 'utf8');
        const parsed = JSON.parse(contents);
        if (typeof parsed === 'object' &&
            parsed !== null &&
            'token' in parsed &&
            typeof parsed.token === 'string' &&
            parsed.token.length > 0) {
            return parsed.token;
        }
        return null;
    }
    catch {
        return null;
    }
}
/**
 * Save a session token to disk.
 * Creates parent directories if they do not exist.
 * Throws if the write fails (unexpected environment error).
 */
export function saveToken(token, filePath = DEFAULT_STORAGE_PATH) {
    const dir = path.dirname(filePath);
    fs.mkdirSync(dir, { recursive: true });
    const session = {
        token,
        created_at: new Date().toISOString(),
    };
    fs.writeFileSync(filePath, JSON.stringify(session, null, 2), 'utf8');
}
/**
 * Remove the session file. No-op if the file does not exist.
 * Throws on unexpected errors (e.g. permission denied).
 */
export function clearToken(filePath = DEFAULT_STORAGE_PATH) {
    try {
        fs.unlinkSync(filePath);
    }
    catch (err) {
        if (err.code === 'ENOENT') {
            return; // File doesn't exist — that's fine
        }
        throw err;
    }
}
//# sourceMappingURL=auth.js.map