"use client";

import {LLMProvider} from "@/features/llm/types/providers";
import {ProviderConfig, PROVIDERS} from "@/features/llm/llmClient";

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
