# Codex Plugin Support

Codex CLI does not have a documented plugin or extension format as of the time this package was created (May 2026).

This directory is a placeholder for Codex plugin support.

## When Codex publishes a plugin format

Once OpenAI publishes a documented plugin/extension format for Codex CLI, support can be added here. The loopback-mcp package already exposes all tools as a stdio MCP server, so integration should be straightforward once the format is known.

## Current workaround

If Codex supports MCP servers via configuration (check the Codex CLI docs), you can point it at `loopback-mcp` the same way you would with any other MCP client:

```json
{
  "mcpServers": {
    "loopback": {
      "command": "npx",
      "args": ["loopback-mcp"]
    }
  }
}
```

Check the Codex CLI documentation for the exact config file location and format.

## Contributing

If you have a working Codex plugin integration, PRs are welcome.
Open an issue at https://github.com/omni-ping/loopback-mcp describing what you built.
