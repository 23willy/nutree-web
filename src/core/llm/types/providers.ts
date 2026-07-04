export type LLMProvider = "openRouter" | "googleGemini";

export type LLMModel = {
    id: string,
    label: string,
    recommended?: boolean,
}

export const PROVIDER_CONFIG: Record<LLMProvider, {label: string}> = {
    openRouter: {label: "OpenRouter"},
    googleGemini: {label: "Google Gemini"},
}

