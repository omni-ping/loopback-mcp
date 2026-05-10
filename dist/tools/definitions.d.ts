export interface ToolDefinition {
    name: string;
    description: string;
    inputSchema: {
        type: 'object';
        properties: Record<string, unknown>;
        required?: string[];
    };
}
export declare const toolDefinitions: ToolDefinition[];
//# sourceMappingURL=definitions.d.ts.map