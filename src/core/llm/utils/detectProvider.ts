"use client";

import {LLMProvider} from "@/core/llm/types/providers";
import {ProviderConfig, PROVIDERS} from "@/core/llm/llmClient";

export function providerForKey(apiKey: string): ProviderConfig | null {
    for (const provider of PROVIDERS) {
        if (provider.keyPrefix && apiKey.startsWith(provider.keyPrefix)) {
            return provider;
        }
    }
    return null;
}

export function detectProvider(APIKey: string): LLMProvider | null {
    return providerForKey(APIKey)?.id ?? null;
}
