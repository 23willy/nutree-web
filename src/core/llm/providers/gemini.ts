"use client";

import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

import { LLMModel } from "@/core/llm/types/providers";
import { LLMChatMessage, LLMChatRequest, LLMProviderClient, LLMResponse } from "@/core/llm/types/llm";

const geminiTextSchema = z.string({
    message: "Gemini response .text was not a string — SDK or API shape may have changed",
});

export const GEMINI_MODELS: LLMModel[] = [
    {id: "gemini-2.5-flash", label: "Gemini 2.5 Flash"},
    {id: "gemini-2.5-pro", label: "Gemini 2.5 Pro"},
    {id: "gemini-2.5-flash-lite", label: "Gemini 2.5 Flash Lite"},
    {id: "gemini-3-flash-preview", label: "Gemini 3 Flash", recommended: true},
    {id: "gemini-3.1-flash-lite-preview", label: "Gemini 3.1 Flash Lite", recommended: true},
    {id: "gemini-3.1-pro-preview", label: "Gemini 3.1 Pro"},
]
// TODO: retrieve models from Gemini API or json cfg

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
