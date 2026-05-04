"use client";

import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

import { LLMModel } from "@/core/llm/types/providers";
import { LLMMessage, LLMProviderClient, LLMResponse } from "@/core/llm/types/llm";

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
    {id: "gemini-embedding-001", label: "Gemini Embedding"},
]
// TODO: retrieve models from Gemini API or json cfg

export type GeminiModel = (typeof GEMINI_MODELS)[keyof typeof GEMINI_MODELS];

function getGeminiClient(apiKey: string): GoogleGenAI {
    return new GoogleGenAI({ apiKey })
}

async function sendGeminiRequest(apiKey: string, model: LLMModel, prompt: string): Promise<string> {
    const client = getGeminiClient(apiKey);
    const response = await client.models.generateContent({
        model: model.id,
        contents: prompt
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
            await sendGeminiRequest(apiKey, this.model, "hi");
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

    async sendMessage(message: LLMMessage): Promise<LLMResponse> {
        const text = await sendGeminiRequest(this.apiKey, this.model, message.content);

        return {
            modelId: this.model.id,
            text
        }
    }

}