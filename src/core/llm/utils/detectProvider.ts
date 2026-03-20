"use client";

import {LLMProvider} from "@/core/llm/types/providers";

export function detectProvider(APIKey: string): LLMProvider | null {
    if(APIKey.startsWith("sk-ant-")) return "anthropic";
    if(APIKey.startsWith("sk-")) return "openAI";
    if(APIKey.startsWith("AIza")) return "googleGemini";
    else return null;
}