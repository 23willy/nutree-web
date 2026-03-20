import { detectProvider } from "./detectProvider";

type APIKeyResult = {
    key: string;
    provider: ReturnType<typeof detectProvider>;
    valid: boolean;
}

const MIN_LENGTHS: Record<string, number> = {
    "Anthropic": 40,
    "OpenAI": 40,
    "Google Gemini": 30,
}

const MAX_LENGTHS: Record<string, number> = {
    "Anthropic": 55,
    "OpenAI": 55,
    "Google Gemini": 55,
}

export function checkApiKey(apiKey: string): APIKeyResult {
    const provider = detectProvider(apiKey);
    const minLength = provider !== null ? MIN_LENGTHS[provider] : undefined;
    const maxLength = provider !== null ? MAX_LENGTHS[provider] : undefined;

    const valid = provider !== null
        && minLength !== undefined && maxLength !== undefined
        && apiKey.length >= minLength
        && apiKey.length <= maxLength;

    return {
        key: apiKey,
        provider,
        valid,
    };
}