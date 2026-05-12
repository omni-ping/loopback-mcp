---
description: Set up the Loopback plugin after installing. Installs dependencies, builds the MCP server, and runs the login flow. Run once after `claude plugin add omni-ping/loopback-mcp` and again after updates.
argument-hint: (no arguments)
---

Set up the Loopback MCP plugin in `${CLAUDE_PLUGIN_ROOT}`. The MCP server is declared in `plugin.json` — Claude Code wires it up automatically. This command handles dependencies, build, and authentication.

## Steps

1. **Check Node.js version.** Run `node --version`. Require v20 or higher. If too old, tell the user to upgrade and abort.

2. **Install dependencies:**

   ```bash
   cd "${CLAUDE_PLUGIN_ROOT}" && npm install
   ```

3. **Build the MCP server:**

   ```bash
   cd "${CLAUDE_PLUGIN_ROOT}" && npm run build
   ```

4. **Check auth status.** Run:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/dist/cli.js" status
   ```

   If already authenticated, report success and skip login.

5. **If not authenticated**, tell the user: "Opening your browser to sign in with your Loopback account (Google Sign-In)." Then run:

   ```bash
   node "${CLAUDE_PLUGIN_ROOT}/dist/cli.js" login
   ```

   This opens the browser for Google OAuth. Wait for it to complete.

6. **Verify the MCP server starts.** The plugin.json mcpServers config handles this automatically — Claude Code will start the server on next tool invocation. Report setup complete.

## After setup

The Loopback MCP tools are now available. Try `search_threads` or `google_calendar` to verify. If you need to re-authenticate later, use `/loopback:login`.
