import { checkApiKey } from "@/features/llm/utils/checkApiKey";
import { checkKey } from "@/features/llm/llmClient";

export type ValidationResult = {
    valid: boolean;
    provider: string | null;
    formatValid: boolean;
    error?: string;
    message?: string;
}

function parseError(error: unknown): { errorText: string; msg: string; isQuota: boolean } {
    const status = typeof error === "object" && error !== null && "status" in error
        ? String((error as { status: unknown }).status)
        : undefined;

    const rawMessage = error instanceof Error
        ? error.message
        : typeof error === "object" && error !== null && "message" in error
            ? String((error as { message: unknown }).message)
            : String(error);

    const msg = rawMessage.toLowerCase();

    const isQuota = msg.includes("quota") ||
        msg.includes("429") ||
        msg.includes("resource_exhausted") ||
        msg.includes("balance") ||
        status === "429";

    const errorText = isQuota
        ? "Quota / Rate Limit Exceeded"
        : status
            ? `Request failed with status ${status}`
            : rawMessage || "API request failed";

    return { errorText, msg, isQuota };
}

export async function validateApiKey(apiKey: string): Promise<ValidationResult> {
    const { valid: formatValid, provider } = checkApiKey(apiKey);

    if (!provider || !formatValid) {
        return {
            valid: false,
            provider: provider?.id ?? null,
            formatValid: false,
            error: "Invalid format or unknown provider"
        }
    }

    try {
        const valid = await checkKey(provider, apiKey);
        return {
            valid,
            provider: provider.id,
            formatValid,
            message: provider.label + " API key is valid"
        }
    } catch (error: unknown) {
        console.error("[validateApiKey] " + provider.label + " error caught:", error);
        const { errorText, msg, isQuota } = parseError(error);
        return {
            valid: isQuota,
            provider: provider.id,
            formatValid,
            error: errorText,
            message: msg
        }
    }
}