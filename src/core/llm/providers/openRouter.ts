import {z} from "zod";
import {LLMModel} from "@/core/llm/types/providers";
import {LLMMessage, LLMProviderClient, LLMResponse} from "@/core/llm/types/llm";

const openRouterKeySchema = z.object({
    data: z.object({
        label: z.string(),
        usage: z.number().optional(),
        limit: z.number().nullable().optional(),
        isFreeTier: z.boolean(),
    })
});

const openRouterTextSchema = z.object({
    choices: z.array(
        z.object({
            message: z.object({
                content: z.string().nullable()
            }),
        })
    ).min(1)
});

export const OPENROUTER_MODELS: LLMModel[] = [
    {"id": "openrouter/free", "label": "OpenRouter Free (Auto)", "recommended": true},
    {"id": "google/gemma-4-31b-it:free" , "label": "Gemma 4 31b Free", "recommended": true},
    {"id": "nvidia/nemotron-3-ultra-550b-a55b:free" , "label": "Nemotron 3 Ultra 55b Free", "recommended": true},
    {"id": "anthropic/claude-sonnet-5" , "label": "Claude Sonnet 5", "recommended": false},
]

export async function callOpenRouter(path: string, apiKey: string, options: RequestInit = {}) {
    const response = await fetch(`https://openrouter.ai/api/v1/${path}`, {
        ...options,
        headers: { Authorization: `Bearer ${apiKey}`, ...options.headers },
    });

    const body= await response.json().catch(() => ({}));

    if(!response.ok) {
        throw {status: response.status, message: body?.error?.message || `Request failed: ${response.status}`};
    }

    return body;
}

function isRateLimitedorQuotaExceeded(error: any): boolean {
    const message = String(error?.message?.toLowerCase());
    return error?.status === 429 || message.includes("quota")
        || message.includes("too many requests") || message.includes("limit");
}

export class OpenRouterProvider implements LLMProviderClient {
    constructor(private apiKey: string, private model: LLMModel = OPENROUTER_MODELS[0]) {}

    async validateApiKey(apiKey: string): Promise<boolean> {
        try {
            const body = await callOpenRouter("/auth/key", apiKey);
            openRouterKeySchema.parse(body);
            return true;
        } catch (error) {
            if (isRateLimitedorQuotaExceeded(error)) throw error;
            return false;
        }
    }

    async sendMessage(message: LLMMessage): Promise<LLMResponse> {
        const body = await callOpenRouter("/chat/completions", this.apiKey, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ model: this.model.id, messages: [{ role: "user", content: message.content }] }),
        });

        const parsed = openRouterTextSchema.parse(body);
        return { modelId: this.model.id, text: parsed.choices[0].message.content ?? "" };
    }
}