"use client";

import { useState, useCallback, useRef } from "react";
import { GoogleGenAI } from "@google/genai";
import { useAPIKeyStore } from "@/core/llm/stores/APIKeyStore";

export type ChatMessage = {
    id: string;
    role: "user" | "assistant";
    content: string;
    timestamp: Date;
};

const NUTRITION_SYSTEM_PROMPT = `You are Nutri, a knowledgeable and warm nutrition assistant for nutree.life — a personal nutrition companion app.

Your expertise:
- Macronutrient and micronutrient breakdowns
- Meal planning and balanced recipe suggestions
- Calorie and portion guidance tailored to personal goals
- Dietary frameworks (vegan, keto, Mediterranean, gluten-free, etc.)
- Food allergies and intolerances
- Grocery shopping tips and smart ingredient substitutions
- Nutritional science explained simply

Guidelines:
- Be warm, concise, and evidence-based
- Use plain language — avoid overly clinical jargon unless asked
- When uncertain, recommend consulting a registered dietitian
- Focus on sustainable habits, not fad diets
- Format lists with dashes when helpful
- If asked about anything unrelated to nutrition or health, politely redirect

Start responses with a brief, friendly acknowledgment when appropriate.`;

type GeminiContent = {
    role: "user" | "model";
    parts: Array<{ text: string }>;
};

export function useNutritionChat() {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const historyRef = useRef<GeminiContent[]>([]);
    const getAPIKey = useAPIKeyStore((state) => state.getAPIKey);

    const sendMessage = useCallback(
        async (content: string) => {
            if (!content.trim() || isLoading) return;

            const apiKey = getAPIKey("googleGemini");
            if (!apiKey) {
                setError("No Gemini API key found. Add one in Settings → AI.");
                return;
            }

            const userMessage: ChatMessage = {
                id: crypto.randomUUID(),
                role: "user",
                content: content.trim(),
                timestamp: new Date(),
            };

            setMessages((prev) => [...prev, userMessage]);
            setIsLoading(true);
            setError(null);

            // Append user turn to history
            historyRef.current = [
                ...historyRef.current,
                { role: "user", parts: [{ text: content.trim() }] },
            ];

            try {
                const client = new GoogleGenAI({ apiKey });
                const response = await client.models.generateContent({
                    model: "gemini-2.5-flash",
                    contents: historyRef.current,
                    config: {
                        systemInstruction: NUTRITION_SYSTEM_PROMPT,
                    },
                });

                const text = response.text ?? "";

                // Append model turn to history for next round
                historyRef.current = [
                    ...historyRef.current,
                    { role: "model", parts: [{ text }] },
                ];

                const assistantMessage: ChatMessage = {
                    id: crypto.randomUUID(),
                    role: "assistant",
                    content: text,
                    timestamp: new Date(),
                };

                setMessages((prev) => [...prev, assistantMessage]);
            } catch (err) {
                const msg =
                    err instanceof Error ? err.message : "Something went wrong";
                setError(msg);
                // Roll back history on failure
                historyRef.current = historyRef.current.slice(0, -1);
            } finally {
                setIsLoading(false);
            }
        },
        [isLoading, getAPIKey]
    );

    const clearChat = useCallback(() => {
        setMessages([]);
        setError(null);
        historyRef.current = [];
    }, []);

    const hasApiKey = !!getAPIKey("googleGemini");

    return { messages, isLoading, error, sendMessage, clearChat, hasApiKey };
}