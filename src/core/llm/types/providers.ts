export type LLMProvider = "anthropic" | "googleGemini" | "openAI";

export type LLMModel = {
    id: string,
    label: string,
    recommended?: boolean,
}

export const PROVIDER_CONFIG: Record<LLMProvider, {label: string}> = {
    anthropic: {label: "Anthropic"},
    googleGemini: {label: "Google Gemini"},
    openAI: {label: "OpenAI"}
}

