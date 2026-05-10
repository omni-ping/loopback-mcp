export declare class ApiError extends Error {
    readonly status: number;
    constructor(message: string, status: number);
}
export interface ApiClientOptions {
    baseUrl: string;
    token: string;
}
export declare class ApiClient {
    readonly baseUrl: string;
    readonly token: string;
    constructor({ baseUrl, token }: ApiClientOptions);
    private authHeaders;
    private handleResponse;
    get(path: string, params?: Record<string, unknown>): Promise<unknown>;
    post(path: string, body: Record<string, unknown>): Promise<unknown>;
    patch(path: string, body: Record<string, unknown>): Promise<unknown>;
    delete(path: string): Promise<unknown>;
    startLogin(redirectUri: string): Promise<{
        authUrl: string;
    }>;
    logout(): Promise<void>;
}
//# sourceMappingURL=api-client.d.ts.map