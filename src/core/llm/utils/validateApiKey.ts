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

            const msg = (error instanceof Error ? error.message : String(error)).toLowerCase();
            const isQuota = msg.includes("quota") || msg.includes("429") || msg.includes("resource_exhausted");

            return {
                valid: isQuota, // Bei Quota-Fehler ist der Key technisch gültig, aber verbraucht
                provider,
                formatValid,
                error: isQuota ? "Quota / Rate Limit Exceeded" : (error instanceof Error ? error.message : "API request failed"),
                message: msg
            }
        }
    } else if (provider === "openAI") {
        return { valid: false, provider, formatValid, error: "OpenAI not yet implemented" };
    } else if (provider === "anthropic") {
        return { valid: false, provider, formatValid, error: "Anthropic not yet implemented" };
    }

    return { valid: false, provider, formatValid, error: "Unknown provider" };
}