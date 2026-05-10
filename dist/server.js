// ---------------------------------------------------------------------------
// loopback-mcp stdio MCP server
//
// Reads session token from ~/.loopback/session.json.
// If no token found, exits with a helpful error message.
// Registers all 14 tools and proxies calls to https://api.loopback.app.
// ---------------------------------------------------------------------------
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema, } from '@modelcontextprotocol/sdk/types.js';
import { ApiClient } from './api-client.js';
import { loadToken, getTokenStoragePath } from './auth.js';
import { toolDefinitions } from './tools/definitions.js';
import { createToolHandlers } from './tools/proxy.js';
const API_BASE_URL = process.env['LOOPBACK_API_URL'] ?? 'https://api.loopback.app';
export async function startServer() {
    const token = loadToken(getTokenStoragePath());
    if (!token) {
        process.stderr.write('loopback-mcp: Not authenticated. Run "npx loopback-mcp login" to sign in.\n');
        process.exit(1);
    }
    const client = new ApiClient({ baseUrl: API_BASE_URL, token });
    const handlers = createToolHandlers(client);
    const server = new Server({
        name: 'loopback-mcp',
        version: '0.1.0',
    }, {
        capabilities: {
            tools: {},
        },
    });
    server.setRequestHandler(ListToolsRequestSchema, async () => {
        return { tools: toolDefinitions };
    });
    server.setRequestHandler(CallToolRequestSchema, async (request) => {
        const { name, arguments: args } = request.params;
        const handler = handlers[name];
        if (!handler) {
            return {
                isError: true,
                content: [{ type: 'text', text: `Unknown tool: ${name}` }],
            };
        }
        const params = (args ?? {});
        const result = await handler(params);
        return {
            isError: result.isError,
            content: result.content.map((c) => ({ type: 'text', text: c.text })),
        };
    });
    const transport = new StdioServerTransport();
    await server.connect(transport);
}
//# sourceMappingURL=server.js.map