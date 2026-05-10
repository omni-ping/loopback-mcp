export declare function getTokenStoragePath(): string;
/**
 * Load the session token from disk.
 * Returns null if the file does not exist, is malformed, or has no token field.
 * Never throws — callers check for null and prompt login.
 */
export declare function loadToken(filePath?: string): string | null;
/**
 * Save a session token to disk.
 * Creates parent directories if they do not exist.
 * Throws if the write fails (unexpected environment error).
 */
export declare function saveToken(token: string, filePath?: string): void;
/**
 * Remove the session file. No-op if the file does not exist.
 * Throws on unexpected errors (e.g. permission denied).
 */
export declare function clearToken(filePath?: string): void;
//# sourceMappingURL=auth.d.ts.map