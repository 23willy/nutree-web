import { providerForKey } from "./detectProvider";
import { ProviderConfig } from "@/features/llm/llmClient";

type APIKeyResult = {
    key: string;
    provider: ProviderConfig | null;
    valid: boolean;
}

export function checkApiKey(apiKey: string): APIKeyResult {
    const provider = providerForKey(apiKey);

    if (!provider) {
        return {
            key: apiKey,
            provider: null,
            valid: false,
        };
    }

    const valid = apiKey.length >= provider.keyLength.min && apiKey.length <= provider.keyLength.max;

    return {
        key: apiKey,
        provider,
        valid,
    };
}
