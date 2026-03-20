export type LLMRole = "researcher" | "journalist";

export interface LLMMessage {
    content: string;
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

export interface LLMProviderClient {
    validateApiKey(apiKey: string): Promise<boolean>;
}
