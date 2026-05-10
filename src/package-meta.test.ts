// ---------------------------------------------------------------------------
// Package metadata tests — DW-3.1, DW-3.5, DW-3.6, DW-3.9
// ---------------------------------------------------------------------------

import { describe, it, expect } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');

function readPackageJson(): Record<string, unknown> {
  const content = fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8');
  return JSON.parse(content) as Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// DW-3.1: package named loopback-mcp
// ---------------------------------------------------------------------------

describe('test_DW_3_1_package_json_name', () => {
  it('package name is loopback-mcp', () => {
    const pkg = readPackageJson();
    expect(pkg.name).toBe('loopback-mcp');
  });

  it('package has bin field pointing to loopback-mcp', () => {
    const pkg = readPackageJson();
    expect(pkg.bin).toBeTruthy();
    const bin = pkg.bin as Record<string, string>;
    expect(bin['loopback-mcp']).toBeTruthy();
  });

  it('package has files field', () => {
    const pkg = readPackageJson();
    expect(Array.isArray(pkg.files)).toBe(true);
    const files = pkg.files as string[];
    expect(files).toContain('dist');
  });
});

// ---------------------------------------------------------------------------
// DW-3.9: publish-ready package
// ---------------------------------------------------------------------------

describe('test_DW_3_9_package_json_publish_ready', () => {
  it('has version field', () => {
    const pkg = readPackageJson();
    expect(typeof pkg.version).toBe('string');
    expect(pkg.version).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('has main or exports field', () => {
    const pkg = readPackageJson();
    expect(pkg.main || pkg.exports).toBeTruthy();
  });

  it('has build script', () => {
    const scripts = readPackageJson().scripts as Record<string, string>;
    expect(scripts.build).toBeTruthy();
  });

  it('has engines.node field', () => {
    const pkg = readPackageJson();
    expect((pkg.engines as Record<string, string> | undefined)?.node).toBeTruthy();
  });

  it('skills directory exists', () => {
    expect(fs.existsSync(path.join(ROOT, 'skills'))).toBe(true);
  });

  it('codex directory exists', () => {
    expect(fs.existsSync(path.join(ROOT, 'codex'))).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// DW-3.5: Claude Code skill files
// ---------------------------------------------------------------------------

describe('test_DW_3_5_skill_files_exist', () => {
  it('skills directory contains at least one .md file', () => {
    const skillsDir = path.join(ROOT, 'skills');
    const files = fs.readdirSync(skillsDir).filter((f) => f.endsWith('.md'));
    expect(files.length).toBeGreaterThan(0);
  });
});

describe('test_DW_3_5_readme_mentions_skills', () => {
  it('README.md exists', () => {
    expect(fs.existsSync(path.join(ROOT, 'README.md'))).toBe(true);
  });

  it('README.md mentions skill install instructions', () => {
    const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
    expect(readme.toLowerCase()).toMatch(/skill/);
    expect(readme.toLowerCase()).toMatch(/install/);
  });
});

// ---------------------------------------------------------------------------
// DW-3.6: Codex plugin placeholder
// ---------------------------------------------------------------------------

describe('test_DW_3_6_codex_placeholder_exists', () => {
  it('codex directory contains a README.md', () => {
    const codexReadme = path.join(ROOT, 'codex', 'README.md');
    expect(fs.existsSync(codexReadme)).toBe(true);
  });

  it('codex README explains placeholder status', () => {
    const codexReadme = path.join(ROOT, 'codex', 'README.md');
    const content = fs.readFileSync(codexReadme, 'utf8');
    expect(content.toLowerCase()).toMatch(/codex/);
    expect(content.toLowerCase()).toMatch(/plugin|format|support/);
  });
});
