import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

import { LLMModel } from "@/core/llm/types/providers";
import {LLMChatMessage, LLMChatRequest, LLMProviderClient, LLMResponse} from "@/core/llm/types/llm";
import {replySchema} from "@/core/chat/chat.schema";

const geminiTextSchema = z.string({
    message: "Gemini response .text was not a string — SDK or API shape may have changed",
});

export const GEMINI_MODELS: LLMModel[] = [
    {id: "gemini-3.8-flash", label: "Gemini 3.8 Flash"},
    {id: "gemini-4-hydrogen", label: "Gemini 4 Hydrogen", recommended: true},
    {id: "gemini-3.5-flash-lite", label: "Gemini 3.5 Flash-Lite", recommended: true},
    {id: "gemini-4-argon", label: "Gemini 4 Argon"},
    {id: "gemini-4-neon", label: "Gemini 4 Neon"},
    {id: "gemini-4-carbon", label: "Gemini 4 Carbon"},
]

export type GeminiModel = (typeof GEMINI_MODELS)[keyof typeof GEMINI_MODELS];

type GeminiContent = {
    role: "user" | "model";
    parts: Array<{ text: string }>;
};

function toGeminiContents(messages: LLMChatMessage[]): GeminiContent[] {
    return messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
    }));
}

async function sendGeminiRequest(
    apiKey: string,
    model: LLMModel,
    contents: GeminiContent[],
    systemPrompt?: string
): Promise<string> {
    const client = new GoogleGenAI({ apiKey });
    const response = await client.models.generateContent({
        model: model.id,
        contents,
        ...(systemPrompt ? { config: { systemInstruction: systemPrompt } } : {}),
    });

    if (response.text === undefined) {
        return "";
    }

    return geminiTextSchema.parse(response.text);
}

type StreamReplyRequest = {
    apiKey: string;
    model: LLMModel;
    messages: LLMChatMessage[];
    systemPrompt: string;
    signal: AbortSignal;
    onText: (text : string) => void;
}

// streams reply + hands json pieces to onText
export async function streamReply({ apiKey, model, messages, systemPrompt, signal, onText }: StreamReplyRequest): Promise<void> {
    const client = new GoogleGenAI({ apiKey });
    const stream = await client.models.generateContentStream({
        model: model.id,
        contents: toGeminiContents(messages),
        config: {
            systemInstruction: systemPrompt,
            responseMimeType: "application/json",
            responseJsonSchema: z.toJSONSchema(replySchema),
            abortSignal: signal
        }
    });

    for await (const chunk of stream) {
        if (chunk.text) {
            onText(chunk.text);
        }
    }

}

export class GeminiProvider implements LLMProviderClient {
    private apiKey: string;
    private model: LLMModel;

    constructor(apiKey: string, model: LLMModel = GEMINI_MODELS[0]) {
        this.apiKey = apiKey;
        this.model = model;
    }

    async validateApiKey(apiKey: string): Promise<boolean> {
        try {
            await sendGeminiRequest(apiKey, this.model, toGeminiContents([{ role: "user", content: "hi" }]));
            return true;
        } catch (error: unknown) {
            const status = typeof error === "object" && error !== null && "status" in error
                ? (error as { status: unknown }).status
                : undefined;
            const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();

            if (status === 429 || message.includes("429") || message.includes("quota") || message.includes("too many requests")) {
                throw error;
            }
            return false;
        }
    }

    async sendChat({ messages, systemPrompt }: LLMChatRequest): Promise<LLMResponse> {
        const text = await sendGeminiRequest(this.apiKey, this.model, toGeminiContents(messages), systemPrompt);

        return {
            modelId: this.model.id,
            text
        }
    }
}
