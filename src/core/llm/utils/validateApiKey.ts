import {checkApiKey} from "@/core/llm/utils/checkApiKey";
import {GeminiProvider} from "@/core/llm/providers/gemini";

export type ValidationResult = {
    valid: boolean;
    provider: string | null;
    formatValid: boolean;
    error?: string;
    message?: string;
}

export async function validateApiKey(apiKey: string): Promise<ValidationResult> {
    console.log("[validateApiKey] Input:", apiKey.slice(0, 8) + "...");

    const {valid: formatValid, provider} = checkApiKey(apiKey);

    console.log("[validateApiKey] Format check:", { formatValid, provider });

    if (!provider) {
        return { valid: false, provider: null, formatValid: false, error: "Invalid format or unknown provider" };
    }

    if (provider === "googleGemini") {
        try {
            const valid = await new GeminiProvider(apiKey).validateApiKey(apiKey);

            return {
                valid,
                provider,
                formatValid,
                message: "Gemini API key is valid"
            }
        } catch (error: unknown) {
            console.error("[validateApiKey] Error caught:", error);

            const status = typeof error === "object" && error !== null && "status" in error
                ? String((error as { status: unknown }).status)
                : undefined;
            const rawMessage = error instanceof Error
                ? error.message
                : typeof error === "object" && error !== null && "message" in error
                    ? String((error as { message: unknown }).message)
                    : String(error);
            const msg = rawMessage.toLowerCase();
            const isQuota = msg.includes("quota") || msg.includes("429") || msg.includes("resource_exhausted") || status === "429";
            const errorText = isQuota
                ? "Quota / Rate Limit Exceeded"
                : status
                    ? `Request failed with status ${status}`
                    : rawMessage || "API request failed";

            return {
                valid: isQuota,
                provider,
                formatValid,
                error: errorText,
                message: msg
            }
        }
    } else if (provider === "anthropic") {
        return { valid: false, provider, formatValid, error: "Anthropic not yet implemented" };
    }

    return { valid: false, provider, formatValid, error: "Unknown provider" };
}