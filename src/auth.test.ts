// ---------------------------------------------------------------------------
// Auth flow tests — DW-3.2, DW-3.7, DW-3.8
// ---------------------------------------------------------------------------

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  getTokenStoragePath,
  loadToken,
  saveToken,
  clearToken,
} from './auth.js';

// ---------------------------------------------------------------------------
// DW-3.2: token storage path
// ---------------------------------------------------------------------------

describe('test_DW_3_2_token_storage_path', () => {
  it('resolves to ~/.loopback/session.json', () => {
    const expected = path.join(os.homedir(), '.loopback', 'session.json');
    expect(getTokenStoragePath()).toBe(expected);
  });
});

// ---------------------------------------------------------------------------
// DW-3.2: token save / load
// ---------------------------------------------------------------------------

describe('test_DW_3_2_login_stores_token', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'loopback-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('saveToken writes session.json to the given directory', () => {
    const filePath = path.join(tmpDir, 'session.json');
    saveToken('my-session-token', filePath);

    expect(fs.existsSync(filePath)).toBe(true);
    const contents = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { token: string; created_at: string };
    expect(contents.token).toBe('my-session-token');
    expect(contents.created_at).toBeTruthy();
  });

  it('saveToken creates parent directory if it does not exist', () => {
    const subDir = path.join(tmpDir, 'new-subdir');
    const filePath = path.join(subDir, 'session.json');
    saveToken('tok123', filePath);

    expect(fs.existsSync(filePath)).toBe(true);
  });

  it('loadToken returns token string from session.json', () => {
    const filePath = path.join(tmpDir, 'session.json');
    fs.writeFileSync(filePath, JSON.stringify({ token: 'loaded-tok', created_at: new Date().toISOString() }));

    const token = loadToken(filePath);
    expect(token).toBe('loaded-tok');
  });

  it('loadToken returns null when file does not exist', () => {
    const filePath = path.join(tmpDir, 'nonexistent.json');
    expect(loadToken(filePath)).toBeNull();
  });

  it('loadToken returns null when file is malformed JSON', () => {
    const filePath = path.join(tmpDir, 'session.json');
    fs.writeFileSync(filePath, 'not json');
    expect(loadToken(filePath)).toBeNull();
  });

  it('loadToken returns null when token field is missing', () => {
    const filePath = path.join(tmpDir, 'session.json');
    fs.writeFileSync(filePath, JSON.stringify({ created_at: new Date().toISOString() }));
    expect(loadToken(filePath)).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// DW-3.7: logout clears local token
// ---------------------------------------------------------------------------

describe('test_DW_3_7_logout_clears_token', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'loopback-test-'));
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('clearToken removes session.json when it exists', () => {
    const filePath = path.join(tmpDir, 'session.json');
    fs.writeFileSync(filePath, JSON.stringify({ token: 'old-tok', created_at: new Date().toISOString() }));

    clearToken(filePath);
    expect(fs.existsSync(filePath)).toBe(false);
  });

  it('clearToken does not throw when file does not exist', () => {
    const filePath = path.join(tmpDir, 'nonexistent.json');
    expect(() => clearToken(filePath)).not.toThrow();
  });
});
