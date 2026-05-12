---
description: Sign out of your Loopback account. Revokes the server session and clears the local token.
argument-hint: (no arguments)
---

Run the Loopback logout flow. This revokes your session on the server and clears the local token.

```bash
node "${CLAUDE_PLUGIN_ROOT}/dist/cli.js" logout
```

After logout, Loopback tools will stop working until you run `/loopback:login` again.
