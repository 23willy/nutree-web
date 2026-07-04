"use client";

import {LLMProvider} from "@/core/llm/types/providers";

export function detectProvider(APIKey: string): LLMProvider | null {
    if (APIKey.startsWith("sk-or-v1-")) return "openRouter";
    if (APIKey.startsWith("AIza")) return "googleGemini";
    else return null;
}