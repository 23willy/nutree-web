export interface LLMMessage {
    content: string;
}

export type LLMChatMessage = {
    role: "user" | "assistant";
    content: string;
};

export interface LLMChatRequest {
    messages: LLMChatMessage[];
    systemPrompt?: string;
}

export interface LLMUsage {
    inputTokens: number;
    outputTokens: number;
}

export interface LLMResponse {
    modelId: string;
    text: string;
    usage?: LLMUsage;
}

/** Error thrown by provider HTTP calls — carries the HTTP status so callers can classify (429, 401, …). */
export class LLMRequestError extends Error {
    status?: number;

    constructor(message: string, status?: number) {
        super(message);
        this.name = "LLMRequestError";
        this.status = status;
    }
}

export interface LLMProviderClient {
    validateApiKey(apiKey: string): Promise<boolean>;
    sendChat(request: LLMChatRequest): Promise<LLMResponse>;
}
