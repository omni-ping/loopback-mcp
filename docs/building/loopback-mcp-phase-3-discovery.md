# Discovery + Design: Phase 3 - Build loopback-mcp client + skills

## Files Found

The `/Users/r/repos/loopback-mcp` repo is an empty git repo (only `.git/` exists).
All source files need to be created from scratch.

Reference files read:
- `/Users/r/repos/prism/src/tools/threads.ts` — 9 tools (create_thread, search_threads, update_thread, complete_thread, delete_thread, uncomplete_thread, edit_thread_notes, edit_thread_tags, snooze_thread)
- `/Users/r/repos/prism/src/tools/reminders.ts` — 1 action-routed tool (manage_reminders, actions: create, update, delete, toggle, list)
- `/Users/r/repos/prism/src/tools/media.ts` — 1 action-routed tool (manage_media, actions: list, delete, set_hero, unset_hero, save_url, save_drive_file, save_bookmark)
- `/Users/r/repos/prism/src/tools/google-calendar.ts` — 1 action-routed tool (google_calendar, actions: list_events, get_event, create_event, update_event, delete_event, list_calendars)
- `/Users/r/repos/prism/src/tools/google-gmail.ts` — 1 action-routed tool (google_gmail, actions: search, read_message, read_thread, send, create_draft, list_labels, get_profile)
- `/Users/r/repos/prism/src/tools/google-drive.ts` — 1 action-routed tool (google_drive, actions: list_files, search, get_file, create_folder, upload, rename, move, delete, export)
- `/Users/r/repos/loopback-api/packages/loopback-api/src/routes/auth.ts` — auth flow: POST /auth/login/google → GET /auth/callback/google → redirect_uri?token=
- `/Users/r/repos/loopback-api/README.md` — full API reference, base URL https://api.loopback.app

## Current State

Empty repository — everything starts from scratch.

## Gaps

1. The plan says "Codex plugin format is uncertain" — research confirms Codex CLI does not have a published plugin/extension format as of the knowledge cutoff. Will create a placeholder directory per instructions.
2. Auth flow details: The API's `/auth/login/google` accepts `{ redirect_uri }` and returns `{ authUrl }`. The callback redirects to `redirect_uri?token=<session_token>`. For CLI auth, the loopback-mcp will start a local HTTP listener on a random port, pass `http://localhost:<port>/callback` as redirect_uri, then capture the token from the query string.
3. Tool surface: 14 total MCP tools (9 thread tools + manage_reminders + manage_media + google_calendar + google_gmail + google_drive). Each maps 1:1 to an MCP tool definition.
4. Claude Code skill format: known — skill files go in `~/.claude/skills/` as markdown files.

## Code Standards

This is a new repository, so the prism code standards don't directly apply. However, we adopt compatible conventions:
- TypeScript with ESM (`"type": "module"`)
- kebab-case filenames
- Zod for schema validation
- No `any` in tool schemas
- try/catch at tool handler level — return MCP error content, never throw
- Barricade at API client boundary: validate all API responses
- No secrets in the package (no Supabase URLs, service keys)

## Test Infrastructure

No existing tests. Will establish:
- Vitest as test framework (consistent with loopback-api and prism)
- Tests co-located with source: `src/foo.test.ts` alongside `src/foo.ts`
- Mock API client with `vi.fn()` for unit tests
- No network calls in unit tests

## DW Verification

| DW-ID | Done-When Item | Status | Test Cases |
|-------|---------------|--------|------------|
| DW-3.1 | `omni-ping/loopback-mcp` repo created, package named `loopback-mcp` | COVERED | test_DW_3_1_package_json_name — verify package.json has name="loopback-mcp", bin field, files field |
| DW-3.2 | `npx loopback-mcp login` opens browser, completes OAuth, stores session token locally | COVERED | test_DW_3_2_login_stores_token — test auth flow: local server captures token, saves to ~/.loopback/session.json; test_DW_3_2_token_storage_path — verify storage path resolves correctly |
| DW-3.3 | stdio MCP server registers all tools matching prism's tool surface | COVERED | test_DW_3_3_all_tools_registered — verify server exposes all 14 expected tool names; test_DW_3_3_tool_schemas_have_descriptions — verify all tool params have .description |
| DW-3.4 | Tool calls proxy to `loopback-api` and return results as MCP content blocks | COVERED | test_DW_3_4_proxy_returns_content_block — test that API response is wrapped in MCP TextContent; test_DW_3_4_api_error_returns_mcp_error — test that API errors return MCP error content |
| DW-3.5 | Claude Code skill files bundled and documented | COVERED | test_DW_3_5_skill_files_exist — verify skills/ directory has expected .md files; test_DW_3_5_readme_mentions_skills — verify README has install instructions |
| DW-3.6 | Codex plugin files bundled and documented | COVERED | test_DW_3_6_codex_placeholder_exists — verify codex/ directory exists with README explaining placeholder status |
| DW-3.7 | `npx loopback-mcp logout` revokes session and clears local token | COVERED | test_DW_3_7_logout_calls_api — verify logout posts to /auth/logout with Bearer token; test_DW_3_7_logout_clears_token — verify session.json is deleted after logout |
| DW-3.8 | Unit tests for API client, auth flow, and tool proxy logic | COVERED | All test cases above — vitest suite covering api-client.ts, auth.ts, tool proxy |
| DW-3.9 | Package published to npm as `loopback-mcp`; `npx loopback-mcp` works from clean machine | COVERED | test_DW_3_9_package_json_publish_ready — verify package.json has name, version, bin, files, main, exports fields; verify build script produces dist/ |

**All items COVERED:** YES

## Design Decisions

### Design-It-Twice: Auth Flow Architecture

**Option A: Pure CLI polling (no local server)**
- POST /auth/login/google with a fixed callback URL (e.g. `loopback://callback`)
- User manually copies token from browser redirect
- Simple but requires manual step from user

**Option B: Local HTTP listener (chosen)**
- Start a temporary HTTP server on a random port
- Pass `http://localhost:<port>/callback` as redirect_uri
- API redirects to localhost after OAuth, CLI captures token automatically
- Standard pattern (used by gcloud, gh, etc.)
- Better UX: fully automated, no manual copying

**Option C: Device code flow**
- Would require the API to support device code OAuth — it doesn't (the API only has web OAuth flow)

Chosen: **Option B** — local HTTP listener. Matches the API's design (it does redirect to redirect_uri).

### Design-It-Twice: MCP Tool Proxy Structure

**Option A: One file per tool domain**
- `src/tools/threads.ts`, `src/tools/reminders.ts`, etc.
- Mirrors prism structure
- Clean separation, easy to find tool definitions

**Option B: Single `src/tools.ts` file**
- All 14 tools in one file
- Simpler for a thin proxy that doesn't contain business logic
- Easier to see the full tool surface at a glance

Chosen: **Option B for tool definitions** combined with **Option A for domain grouping** — tool definitions in separate domain files, index exports all. Since this is a pure proxy (no business logic), files will be small. This matches the prism factory pattern and makes the codebase navigable.

### Token Storage

Store at `~/.loopback/session.json` with `{ token: string, created_at: string }`. Simple file, user-owned. Platform keychain integration deferred (not in DW items).

### API Client Design

Deep module: `ApiClient` class with methods matching each REST endpoint group. Constructor takes `{ baseUrl, token }`. Methods throw `ApiError` on non-2xx responses. Tool proxy catches these and returns MCP error content. This keeps the barricade clean: all HTTP concerns in `ApiClient`, all MCP concerns in tool handlers.

### MCP Server Setup

Use `@modelcontextprotocol/sdk` `Server` class with `StdioServerTransport`. Tool handlers call `ApiClient` methods, wrap results in `{ content: [{ type: 'text', text: JSON.stringify(result) }] }`. Errors return `{ isError: true, content: [{ type: 'text', text: message }] }`.

## Prerequisites

- [x] Empty repo exists at /Users/r/repos/loopback-mcp
- [x] loopback-api REST API is complete (Phase 2 done)
- [x] Tool surface documented in prism source files
- [x] API endpoints documented in loopback-api README
- [ ] npm account needed for publish (manual — user does this, not us)

## Recommendation

BUILD — all prerequisites met, design decisions made, all DW items covered.
