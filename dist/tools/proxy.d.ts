import { ApiClient } from '../api-client.js';
interface TextContent {
    type: 'text';
    text: string;
}
interface ToolResult {
    content: TextContent[];
    isError?: boolean;
}
export declare const EXPECTED_TOOL_NAMES: string[];
type Params = Record<string, unknown>;
type Handler = (params: Params) => Promise<ToolResult>;
type HandlerMap = Record<string, Handler>;
export declare function createToolHandlers(client: ApiClient): HandlerMap;
export {};
//# sourceMappingURL=proxy.d.ts.map