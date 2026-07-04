import { detectProvider } from "./detectProvider";

type APIKeyResult = {
    key: string;
    provider: ReturnType<typeof detectProvider>;
    valid: boolean;
}

const MIN_LENGTHS: Record<string, number> = {
    openRouter: 60,
    googleGemini: 30,
}

const MAX_LENGTHS: Record<string, number> = {
    openRouter: 100,
    googleGemini: 55,
}

export function checkApiKey(apiKey: string): APIKeyResult {
    const provider = detectProvider(apiKey);

    if (!provider) {
        return {
            key: apiKey,
            provider: null,
            valid: false,
        };
    }

    const minLength = MIN_LENGTHS[provider];
    const maxLength = MAX_LENGTHS[provider];

    const valid = apiKey.length >= minLength && apiKey.length <= maxLength;

    return {
        key: apiKey,
        provider,
        valid,
    };
}