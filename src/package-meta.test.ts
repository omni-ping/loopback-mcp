// ---------------------------------------------------------------------------
// Plugin structure tests — validates Claude Code plugin format
// ---------------------------------------------------------------------------

import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

function readJson(relPath: string): Record<string, unknown> {
  const content = fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  return JSON.parse(content) as Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// plugin.json
// ---------------------------------------------------------------------------

describe('plugin.json', () => {
  it('exists at .claude-plugin/plugin.json', () => {
    expect(fs.existsSync(path.join(ROOT, '.claude-plugin', 'plugin.json'))).toBe(true);
  });

  it('has name field', () => {
    const plugin = readJson('.claude-plugin/plugin.json');
    expect(plugin.name).toBe('loopback');
  });

  it('has mcpServers config', () => {
    const plugin = readJson('.claude-plugin/plugin.json');
    const servers = plugin.mcpServers as Record<string, unknown>;
    expect(servers).toBeTruthy();
    expect(servers.loopback).toBeTruthy();
  });

  it('mcpServers points to dist/cli.js', () => {
    const plugin = readJson('.claude-plugin/plugin.json');
    const servers = plugin.mcpServers as Record<string, Record<string, unknown>>;
    const loopback = servers.loopback;
    expect(loopback.command).toBe('node');
    expect(loopback.args).toContain('${CLAUDE_PLUGIN_ROOT}/dist/cli.js');
  });
});

// ---------------------------------------------------------------------------
// commands/
// ---------------------------------------------------------------------------

describe('commands', () => {
  it('commands directory exists', () => {
    expect(fs.existsSync(path.join(ROOT, 'commands'))).toBe(true);
  });

  it('setup.md exists', () => {
    expect(fs.existsSync(path.join(ROOT, 'commands', 'setup.md'))).toBe(true);
  });

  it('login.md exists', () => {
    expect(fs.existsSync(path.join(ROOT, 'commands', 'login.md'))).toBe(true);
  });

  it('logout.md exists', () => {
    expect(fs.existsSync(path.join(ROOT, 'commands', 'logout.md'))).toBe(true);
  });

  it('loopback.md skill exists', () => {
    expect(fs.existsSync(path.join(ROOT, 'commands', 'loopback.md'))).toBe(true);
  });

  it('loopback.md contains workflow guidance (not just tool catalog)', () => {
    const content = fs.readFileSync(path.join(ROOT, 'commands', 'loopback.md'), 'utf8');
    expect(content).toMatch(/search before creating/i);
    expect(content).toMatch(/gotcha/i);
  });
});

// ---------------------------------------------------------------------------
// package.json — no npm-publish artifacts
// ---------------------------------------------------------------------------

describe('package.json', () => {
  it('name is loopback-mcp', () => {
    const pkg = readJson('package.json');
    expect(pkg.name).toBe('loopback-mcp');
  });

  it('is private (not published to npm)', () => {
    const pkg = readJson('package.json');
    expect(pkg.private).toBe(true);
  });

  it('has no bin field', () => {
    const pkg = readJson('package.json');
    expect(pkg.bin).toBeUndefined();
  });

  it('has no files field', () => {
    const pkg = readJson('package.json');
    expect(pkg.files).toBeUndefined();
  });

  it('has no prepublishOnly script', () => {
    const scripts = readJson('package.json').scripts as Record<string, string>;
    expect(scripts.prepublishOnly).toBeUndefined();
  });

  it('has build script', () => {
    const scripts = readJson('package.json').scripts as Record<string, string>;
    expect(scripts.build).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// old directories removed
// ---------------------------------------------------------------------------

describe('removed artifacts', () => {
  it('skills/ directory does not exist', () => {
    expect(fs.existsSync(path.join(ROOT, 'skills'))).toBe(false);
  });

  it('codex/ directory does not exist', () => {
    expect(fs.existsSync(path.join(ROOT, 'codex'))).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// README
// ---------------------------------------------------------------------------

describe('README', () => {
  it('exists', () => {
    expect(fs.existsSync(path.join(ROOT, 'README.md'))).toBe(true);
  });

  it('documents plugin install via claude plugin add', () => {
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    expect(readme).toMatch(/claude plugin add/);
  });

  it('documents /loopback:setup', () => {
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    expect(readme).toMatch(/\/loopback:setup/);
  });

  it('does not reference npx', () => {
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    expect(readme).not.toMatch(/npx/);
  });
});
