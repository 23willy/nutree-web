"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useAPIKeyStore } from "@/core/llm/stores/APIKeyStore";
import { useUserStore, type FoodPreferences } from "@/user/stores/UserStore";
import { createProviderClient, getDefaultModelId, getModel, getProviderForModel, PROVIDER_MODELS } from "@/core/llm/models";
import { PROVIDER_CONFIG } from "@/core/llm/types/providers";
import type { LLMChatMessage } from "@/core/llm/types/llm";
import commandsConfig from "@/data/commands.json";
import { parseRecipeResponse } from "@/core/llm/utils/parseRecipeResponse";
import { parseSuggestionsResponse } from "@/core/llm/utils/parseSuggestionsResponse";
import type { ParsedRecipe } from "@/core/recipes/types/recipeExport";
import type { RecipeSuggestion } from "@/core/recipes/types/recipeSuggestion";
export type { RecipeSuggestion };

export type ChatMessage = {
    id: string;
    role: "user" | "assistant" | "error" | "suggestions";
    content: string;
    suggestions?: RecipeSuggestion[];
};

// ─── Model availability cookies ───────────────────────────────────────────────

const COOKIE_PREFIX = "nutree_model_down_";

function cookieKey(modelId: string) {
    return COOKIE_PREFIX + modelId.replace(/[^a-z0-9]/gi, "_");
}

export function markModelUnavailable(modelId: string): void {
    if (typeof document === "undefined") return;
    document.cookie = `${cookieKey(modelId)}=1; path=/; max-age=3600; SameSite=Lax`;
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
        return `**${modelId}** is unavailable — your API key doesn't have access to this model or you've hit your quota (429). It has been blocked for 1h. Switch models using the toolbar.`;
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
    diet: string | null;
    foodPreferences: FoodPreferences;
    selectedWeightGoal: string | null;
    nutritionGoals: string[];
}): string {
    const ctx: string[] = [commandsConfig.systemPrompt];

    if (profile.name) ctx.push(`The user's name is ${profile.name}.`);
    if (profile.selectedWeightGoal) ctx.push(`Their weight goal is to ${profile.selectedWeightGoal} weight.`);
    if (profile.diet) ctx.push(`Diet: ${profile.diet}.`);
    if (profile.foodPreferences.never.length) ctx.push(`Never use: ${profile.foodPreferences.never.join(", ")}.`);
    if (profile.foodPreferences.ratherNot.length) ctx.push(`Avoid if possible: ${profile.foodPreferences.ratherNot.join(", ")}.`);
    if (profile.foodPreferences.love.length) ctx.push(`Loves: ${profile.foodPreferences.love.join(", ")}.`);
    if (profile.nutritionGoals.length) ctx.push(`Nutrition goals: ${profile.nutritionGoals.join(", ")}.`);

    return ctx.join("\n");
}

function makeMessage(role: ChatMessage["role"], content: string, suggestions?: RecipeSuggestion[]): ChatMessage {
    return { id: crypto.randomUUID(), role, content, suggestions };
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export interface SendMessageOpts {
    parseAsRecipe?: boolean;
    setsRecipeContext?: boolean;
    parseAsSuggestions?: boolean;
}

export interface NutritionChatState {
    messages: ChatMessage[];
    isLoading: boolean;
    isExporting: boolean;
    pendingRecipe: ParsedRecipe | null;
    clearPendingRecipe: () => void;
    canExport: boolean;
    disableExport: () => void;
    /** Call after a successful Liveblocks write — pushes the success message. Silent on skip (success=false). */
    resolveExport: (success: boolean, recipeTitle?: string) => void;
    sendMessage: (prompt: string, display?: string, opts?: SendMessageOpts) => Promise<void>;
    clearChat: () => void;
    hasApiKey: boolean;
    selectedModel: string;
    setSelectedModel: (model: string) => void;
}

export function useNutritionChat(): NutritionChatState {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [pendingRecipe, setPendingRecipe] = useState<ParsedRecipe | null>(null);
    const [canExport, setCanExport] = useState(false);
    const isLoadingRef = useRef(false);
    const apiKeys = useAPIKeyStore((state) => state.apiKeys);
    const [selectedModel, setSelectedModel] = useState(
        () => getDefaultModelId(useAPIKeyStore.getState().apiKeys) ?? PROVIDER_MODELS.googleGemini[0].id
    );
    const historyRef = useRef<LLMChatMessage[]>([]);

    // Keys hydrate async (consent-gated) and can be removed in Settings mid-session —
    // if the selected model's provider has no key, fall back to the first provider that does.
    useEffect(() => {
        setSelectedModel((current) => {
            const provider = getProviderForModel(current);
            if (provider && apiKeys[provider]) return current;
            return getDefaultModelId(apiKeys) ?? current;
        });
    }, [apiKeys]);

    const getAPIKey = useAPIKeyStore((state) => state.getAPIKey);
    const { name, diet, foodPreferences, selectedWeightGoal, nutritionGoals } = useUserStore();

    const clearPendingRecipe = useCallback(() => setPendingRecipe(null), []);
    const disableExport = useCallback(() => setCanExport(false), []);

    const resolveExport = useCallback((success: boolean, recipeTitle?: string) => {
        if (success) {
            setMessages((prev) => [
                ...prev,
                makeMessage("assistant", `✓ **${recipeTitle ?? "Recipe"}** exported to your board.`),
            ]);
        }
        // silent on skip — no message added
    }, []);

    const sendMessage = useCallback(
        async (content: string, display?: string, opts?: SendMessageOpts) => {
            const { parseAsRecipe = false, setsRecipeContext = false, parseAsSuggestions = false } = opts ?? {};
            if (!content.trim() || isLoadingRef.current) return;

            if (isModelUnavailable(selectedModel)) {
                setMessages((prev) => [...prev, makeMessage("error",
                    `**${selectedModel}** is blocked for 1h due to a previous access/quota error (429). Switch to a different model using the toolbar.`
                )]);
                return;
            }

            const provider = getProviderForModel(selectedModel);
            if (!provider) {
                setMessages((prev) => [...prev, makeMessage("error",
                    `**${selectedModel}** is not a known model. Pick a model using the toolbar.`
                )]);
                return;
            }

            const apiKey = getAPIKey(provider);
            if (!apiKey) {
                setMessages((prev) => [...prev, makeMessage("error",
                    `No ${PROVIDER_CONFIG[provider].label} API key found. Add one in **Settings → AI**.`
                )]);
                return;
            }

            const userMsg = makeMessage("user", display ?? content.trim());
            setMessages((prev) => [...prev, userMsg]);

            isLoadingRef.current = true;
            setIsLoading(true);
            if (parseAsRecipe) setIsExporting(true);

            const MAX_HISTORY = 20;
            historyRef.current = [
                ...historyRef.current,
                { role: "user" as const, content: content.trim() },
            ].slice(-MAX_HISTORY);

            try {
                const model = getModel(provider, selectedModel)!;
                const client = createProviderClient(provider, apiKey, model);
                const response = await client.sendChat({
                    messages: historyRef.current,
                    systemPrompt: buildSystemPrompt({
                        name,
                        diet,
                        foodPreferences,
                        selectedWeightGoal,
                        nutritionGoals,
                    }),
                });

                const text = response.text;

                if (!text.trim()) {
                    historyRef.current = historyRef.current.slice(0, -1);
                    setMessages((prev) => [...prev, makeMessage("error", "No response received. Please try again.")]);
                    return;
                }

                historyRef.current = [
                    ...historyRef.current,
                    { role: "assistant" as const, content: text },
                ].slice(-MAX_HISTORY);

                if (parseAsRecipe) {
                    const { recipe } = parseRecipeResponse(text);
                    if (recipe) {
                        setPendingRecipe(recipe);
                    } else {
                        setMessages((prev) => [...prev, makeMessage("error", "Couldn't export — no valid recipe was found in this conversation.")]);
                    }
                } else if (parseAsSuggestions) {
                    const suggestions = parseSuggestionsResponse(text);
                    if (suggestions) {
                        setMessages((prev) => [...prev, makeMessage("suggestions", "", suggestions)]);
                    } else {
                        setMessages((prev) => [...prev, makeMessage("assistant", text)]);
                    }
                } else {
                    if (setsRecipeContext) setCanExport(true);
                    setMessages((prev) => [...prev, makeMessage("assistant", text)]);
                }
            } catch (err) {
                historyRef.current = historyRef.current.slice(0, -1);
                setMessages((prev) => [...prev, makeMessage("error", classifyError(err, selectedModel))]);
            } finally {
                isLoadingRef.current = false;
                setIsLoading(false);
                setIsExporting(false);
            }
        },
        [getAPIKey, selectedModel, name, diet, foodPreferences, selectedWeightGoal, nutritionGoals]
    );

    const clearChat = useCallback(() => {
        setMessages([]);
        setPendingRecipe(null);
        setCanExport(false);
        setIsExporting(false);
        historyRef.current = [];
    }, []);

    return {
        messages,
        isLoading,
        isExporting,
        pendingRecipe,
        clearPendingRecipe,
        canExport,
        disableExport,
        resolveExport,
        sendMessage,
        clearChat,
        hasApiKey: Object.values(apiKeys).some(Boolean),
        selectedModel,
        setSelectedModel,
    };
}