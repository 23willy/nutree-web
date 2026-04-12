"use client";

import { useState, useCallback, useRef } from "react";
import { GoogleGenAI } from "@google/genai";
import { useAPIKeyStore } from "@/core/llm/stores/APIKeyStore";
import { useUserStore } from "@/user/stores/UserStore";
import { GEMINI_MODELS } from "@/core/llm/providers/gemini";
import commandsConfig from "@/data/commands.json";

export type ChatMessage = {
    id: string;
    role: "user" | "assistant" | "error";
    content: string;
};

type GeminiContent = {
    role: "user" | "model";
    parts: Array<{ text: string }>;
};

// ─── Model availability cookies ───────────────────────────────────────────────

const COOKIE_PREFIX = "nutri_model_down_";

function cookieKey(modelId: string) {
    return COOKIE_PREFIX + modelId.replace(/[^a-z0-9]/gi, "_");
}

export function markModelUnavailable(modelId: string): void {
    if (typeof document === "undefined") return;
    document.cookie = `${cookieKey(modelId)}=1; path=/; max-age=86400; SameSite=Lax`;
}

export function isModelUnavailable(modelId: string): boolean {
    if (typeof document === "undefined") return false;
    const key = cookieKey(modelId);
    return document.cookie.split(";").some((c) => c.trim().startsWith(`${key}=`));
}

// ─── Error classification ─────────────────────────────────────────────────────

function getStatusCode(err: unknown): number | null {
    if (!(err instanceof Error)) return null;
    const status = (err as { status?: number; httpStatus?: number }).status
        ?? (err as { httpStatus?: number }).httpStatus;
    if (status !== undefined) return status;
    const match = err.message.match(/\[(\d{3})\s/);
    return match ? parseInt(match[1], 10) : null;
}

function classifyError(err: unknown, modelId: string): string {
    const status = getStatusCode(err);
    const msg = err instanceof Error ? err.message.toLowerCase() : "";

    if (status === 503 || msg.includes("503") || msg.includes("overloaded") || msg.includes("service unavailable")) {
        return `**${modelId}** is temporarily overloaded (503). Please try again in a moment.`;
    }

    if (status === 429 || msg.includes("429") || msg.includes("quota") || msg.includes("too many requests") || msg.includes("rate limit")) {
        markModelUnavailable(modelId);
        return `**${modelId}** is unavailable — your API key doesn't have access to this model or you've hit your quota (429). It has been blocked for 24h. Switch models using the toolbar.`;
    }

    if (status === 401 || msg.includes("401") || msg.includes("api key") || msg.includes("unauthorized")) {
        return "Your API key appears to be invalid. Check it in Settings.";
    }

    if (status === 404 || msg.includes("404") || msg.includes("not found")) {
        return `**${modelId}** was not found. It may have been deprecated — try a different model.`;
    }

    return err instanceof Error ? err.message : "Something went wrong. Please try again.";
}

// ─── System prompt ────────────────────────────────────────────────────────────

function buildSystemPrompt(profile: {
    name: string | null;
    nutritionPreferences: string[];
    selectedWeightGoal: string | null;
    nutritionGoals: string[];
}): string {
    const ctx: string[] = [commandsConfig.systemPrompt];

    if (profile.name) ctx.push(`The user's name is ${profile.name}.`);
    if (profile.selectedWeightGoal) ctx.push(`Their weight goal is to ${profile.selectedWeightGoal} weight.`);
    if (profile.nutritionPreferences.length) ctx.push(`Dietary preferences: ${profile.nutritionPreferences.join(", ")}.`);
    if (profile.nutritionGoals.length) ctx.push(`Nutrition goals: ${profile.nutritionGoals.join(", ")}.`);

    return ctx.join("\n");
}

function errorMessage(content: string): ChatMessage {
    return { id: crypto.randomUUID(), role: "error", content };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export interface NutritionChatState {
    messages: ChatMessage[];
    isLoading: boolean;
    /**
     * @param prompt  The text sent to the LLM (may be an expanded command prompt).
     * @param display Optional shorter label shown in the user bubble (e.g. "/mealplan 5 days").
     *                Falls back to `prompt` when omitted.
     */
    sendMessage: (prompt: string, display?: string) => Promise<void>;
    clearChat: () => void;
    hasApiKey: boolean;
    selectedModel: string;
    setSelectedModel: (model: string) => void;
}

export function useNutritionChat(): NutritionChatState {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const isLoadingRef = useRef(false);
    const [selectedModel, setSelectedModel] = useState(GEMINI_MODELS[0].id);
    const historyRef = useRef<GeminiContent[]>([]);

    const getAPIKey = useAPIKeyStore((state) => state.getAPIKey);
    const { name, nutritionPreferences, selectedWeightGoal, nutritionGoals } = useUserStore();

    const sendMessage = useCallback(
        async (content: string, display?: string) => {
            if (!content.trim() || isLoadingRef.current) return;

            if (isModelUnavailable(selectedModel)) {
                setMessages((prev) => [...prev, errorMessage(
                    `**${selectedModel}** is blocked for 24h due to a previous access/quota error (429). Switch to a different model using the toolbar.`
                )]);
                return;
            }

            const apiKey = getAPIKey("googleGemini");
            if (!apiKey) {
                setMessages((prev) => [...prev, errorMessage(
                    "No Gemini API key found. Add one in **Settings → AI**."
                )]);
                return;
            }

            const userMsg: ChatMessage = {
                id: crypto.randomUUID(),
                role: "user",
                content: display ?? content.trim(),
            };

            setMessages((prev) => [...prev, userMsg]);
            isLoadingRef.current = true;
            setIsLoading(true);

            const MAX_HISTORY = 20;
            historyRef.current = [
                ...historyRef.current,
                { role: "user" as const, parts: [{ text: content.trim() }] },
            ].slice(-MAX_HISTORY);

            try {
                const client = new GoogleGenAI({ apiKey });
                const response = await client.models.generateContent({
                    model: selectedModel,
                    contents: historyRef.current,
                    config: {
                        systemInstruction: buildSystemPrompt({
                            name,
                            nutritionPreferences,
                            selectedWeightGoal,
                            nutritionGoals,
                        }),
                    },
                });

                const text = response.text ?? "";

                if (!text.trim()) {
                    historyRef.current = historyRef.current.slice(0, -1);
                    setMessages((prev) => [...prev, errorMessage("No response received. Please try again.")]);
                    return;
                }

                historyRef.current = [
                    ...historyRef.current,
                    { role: "model" as const, parts: [{ text }] },
                ].slice(-MAX_HISTORY);

                setMessages((prev) => [
                    ...prev,
                    { id: crypto.randomUUID(), role: "assistant", content: text },
                ]);
            } catch (err) {
                historyRef.current = historyRef.current.slice(0, -1);
                setMessages((prev) => [...prev, errorMessage(classifyError(err, selectedModel))]);
            } finally {
                isLoadingRef.current = false;
                setIsLoading(false);
            }
        },
        [getAPIKey, selectedModel, name, nutritionPreferences, selectedWeightGoal, nutritionGoals]
    );

    const clearChat = useCallback(() => {
        setMessages([]);
        historyRef.current = [];
    }, []);

    return {
        messages,
        isLoading,
        sendMessage,
        clearChat,
        hasApiKey: !!getAPIKey("googleGemini"),
        selectedModel,
        setSelectedModel,
    };
}
