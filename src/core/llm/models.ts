import { GEMINI_MODELS, GeminiProvider } from "@/core/llm/providers/gemini";
import { OPENROUTER_MODELS, OpenRouterProvider } from "@/core/llm/providers/openRouter";
import type { LLMModel, LLMProvider } from "@/core/llm/types/providers";
import type { LLMProviderClient } from "@/core/llm/types/llm";

/** Single registry the model picker and the chat hook consume. Order defines default-selection preference. */
export const PROVIDER_MODELS: Record<LLMProvider, LLMModel[]> = {
    googleGemini: GEMINI_MODELS,
    openRouter: OPENROUTER_MODELS,
};

export function getProviderForModel(modelId: string): LLMProvider | null {
    for (const [provider, models] of Object.entries(PROVIDER_MODELS) as [LLMProvider, LLMModel[]][]) {
        if (models.some((m) => m.id === modelId)) return provider;
    }
    return null;
}

export function getModel(provider: LLMProvider, modelId: string): LLMModel | null {
    return PROVIDER_MODELS[provider].find((m) => m.id === modelId) ?? null;
}

/** First recommended (else first) model of the first provider that has an API key. */
export function getDefaultModelId(apiKeys: Partial<Record<LLMProvider, string>>): string | null {
    for (const [provider, models] of Object.entries(PROVIDER_MODELS) as [LLMProvider, LLMModel[]][]) {
        if (!apiKeys[provider] || models.length === 0) continue;
        return (models.find((m) => m.recommended) ?? models[0]).id;
    }
    return null;
}

export function createProviderClient(provider: LLMProvider, apiKey: string, model: LLMModel): LLMProviderClient {
    switch (provider) {
        case "googleGemini": return new GeminiProvider(apiKey, model);
        case "openRouter":   return new OpenRouterProvider(apiKey, model);
    }
}