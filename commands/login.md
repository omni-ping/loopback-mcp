---
description: Sign in to your Loopback account. Opens a browser for Google OAuth. Use when authentication has expired or you need to switch accounts.
argument-hint: (no arguments)
---

Run the Loopback login flow. This opens your browser for Google Sign-In and stores a session token locally.

```bash
node "${CLAUDE_PLUGIN_ROOT}/dist/cli.js" login
```

The browser will open automatically. Sign in with the same Google account you use in the Loopback app. When complete, the terminal will confirm "Login successful."

If the browser doesn't open, the CLI prints a URL to visit manually.
