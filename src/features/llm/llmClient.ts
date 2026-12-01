import {LLMModel} from "@/features/llm/types/providers";
import {LLMChatMessage, LLMRequestError} from "@/features/llm/types/llm";
import {z} from "zod";
import {ChatErrorCode} from "@/features/chat/stores/ChatStore";
import {replySchema} from "@/features/chat/chat.schemas";
import providers from "@/features/llm/providers.json";

export type ProviderConfig = {
    id: string;
    label: string;
    baseUrl: string;
    keyPrefix?: string;
    keyLength: { min: number; max: number };
    keyUrl: string;
    keyCheckPath: string;
    models: LLMModel[];
}

export type FinishReason = "done" | "tooLong" | "blocked" | "failed";

export const PROVIDERS: ProviderConfig[] = providers;

export const PROVIDER_NAMES = PROVIDERS.map((provider) => provider.label).join(", ");

export function findProvider(id: string): ProviderConfig | undefined {
    return PROVIDERS.find((provider) => provider.id === id);
}

export function findModel(modelId: string): LLMModel | undefined {
    for (const provider of PROVIDERS) {
        const model = provider.models.find((model) => model.id === modelId);
        if (model) {
            return model;
        }
    }
    return undefined;
}

type StreamReplyRequest = {
    provider: ProviderConfig;
    apiKey: string;
    model: LLMModel;
    messages: LLMChatMessage[];
    systemPrompt: string;
    signal: AbortSignal;
    onText: (text: string) => void;
    onThinking: (text: string) => void;
};

const errorBodySchema = z.object({
    error: z.object({
        message: z.string()
    })
});

const chunkSchema = z.object({
    choices: z.array(z.object({
        delta: z.object({ content: z.string().nullish(), reasoning: z.string().nullish() }).optional(),
        finish_reason: z.string().nullish()
    }))
});

type StreamChunk = z.infer<typeof chunkSchema>;

function authHeaders(apiKey: string) {
    return {
        "Authorization": "Bearer " + apiKey,
        "Content-Type": "application/json"
    }
}

async function requestError(response: Response): Promise<LLMRequestError> {
    const body = await response.json().catch(() => null);
    // gemini wraps its error body in an array, so:
    const data = Array.isArray(body) ? body[0] : body;
    const parsed = errorBodySchema.safeParse(data);

    if (parsed.success) {
        return new LLMRequestError(parsed.data.error.message, response.status);
    }
    return new LLMRequestError("Request failed: " + response.status, response.status);
}

async function readLines(body: ReadableStream<Uint8Array>, onLine: (line: string) => void): Promise<void> {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
        const { done, value } = await reader.read();
        if (done) {
            break;
        }

        buffer = buffer + decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
            onLine(line);
        }
    }

    if (buffer !== "") {
        onLine(buffer);
    }
}

const DATA_PREFIX = "data:";

function chunkOf(line: string): StreamChunk | null {
    const trimmed = line.trim();
    if (!trimmed.startsWith(DATA_PREFIX)) {
        return null;
    }

    const data = trimmed.slice(DATA_PREFIX.length).trim();
    if (data === "[DONE]") {
        return null;
    }

    try {
        const parsed = chunkSchema.safeParse(JSON.parse(data));
        return parsed.success ? parsed.data : null;
    } catch {
        return null;
    }
}

function finishReasonOf(apiReason: string): FinishReason {
    if (apiReason === "stop") {
        return "done";
    }
    if (apiReason === "length") {
        return "tooLong";
    }
    if (apiReason === "content_filter") {
        return "blocked";
    }
    return "failed";
}

export async function streamReply({ provider, apiKey, model, messages, systemPrompt, signal, onText, onThinking }: StreamReplyRequest): Promise<FinishReason> {
    const response = await fetch(provider.baseUrl + "/chat/completions", {
        method: "POST",
        headers: authHeaders(apiKey),
        signal,
        body: JSON.stringify({
            model: model.id,
            stream: true,
            messages: [{ role: "system", content: systemPrompt }, ...messages],
            response_format: {
                type: "json_schema",
                json_schema: { name: "reply", schema: z.toJSONSchema(replySchema) }
            }
        })
    });

    if (!response.ok || !response.body) {
        throw await requestError(response);
    }

    let finishReason: FinishReason = "done";

    await readLines(response.body, (line) => {
        const choice = chunkOf(line)?.choices[0];
        if (!choice) {
            return;
        }

        if (choice.delta?.reasoning) {
            onThinking(choice.delta.reasoning);
        }
        if (choice.delta?.content) {
            onText(choice.delta.content);
        }
        if (choice.finish_reason) {
            finishReason = finishReasonOf(choice.finish_reason);
        }
    });

    return finishReason;
}

export async function checkKey(provider: ProviderConfig, apiKey: string): Promise<boolean> {
    const response = await fetch(provider.baseUrl + provider.keyCheckPath, { headers: authHeaders(apiKey) });

    if (response.status === 429) {
        throw await requestError(response);
    }
    return response.ok;
}

export function errorCode(error: unknown): ChatErrorCode {
    if (!(error instanceof LLMRequestError)) {
        return "other";
    }
    if (error.status === 429) {
        return "limit";
    }
    if (error.status === 401 || error.status === 403 || error.message.includes("API key")) {
        return "badKey";
    }
    return "other";
}