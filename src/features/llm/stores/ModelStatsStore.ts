import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { createConditionalStorage } from "@/lib/createMemoryStorage";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import { useSettingsStore } from "@/features/settings/stores/SettingsStore";
import { LLMModel } from "@/features/llm/types/providers";

export type ModelEvent = "clean" | "problem" | "loop" | "kept";
export type ModelLabel = "recommended" | "unlabeled" | "notRecommended";

interface ModelStatsState {
    scores: Record<string, number>;
    recordEvent: (model: LLMModel, event: ModelEvent) => void;
}

const RECOMMENDED_FROM = 0.75;
const NOT_RECOMMENDED_BELOW = 0.5;

function startScore(model: LLMModel): number {
    if (model.jsonMode === false) {
        return 0.3;
    }
    if (model.recommended) {
        return 0.8;
    }
    return 0.6;
}

function nextScore(score: number, event: ModelEvent): number {
    if (event === "clean") {
        return score * 0.8 + 0.2;
    }
    if (event === "problem") {
        return score * 0.8;
    }
    if (event === "loop") {
        return score * 0.5;
    }
    return score * 0.9 + 0.1;
}

export function scoreOf(model: LLMModel, scores: Record<string, number>): number {
    return scores[model.id] ?? startScore(model);
}

export function labelOf(score: number): ModelLabel {
    if (score >= RECOMMENDED_FROM) {
        return "recommended";
    }
    if (score < NOT_RECOMMENDED_BELOW) {
        return "notRecommended";
    }
    return "unlabeled";
}

const isAllowedToStoreLocally = () => useSettingsStore.getState().allowLocalStorage;
const modelStatsStorage = createJSONStorage(() => createConditionalStorage(isAllowedToStoreLocally));

export const useModelStatsStore = create<ModelStatsState>()(persist((set, get) => ({
    scores: {},

    recordEvent: (model, event) => {
        const scores = get().scores;
        set({ scores: { ...scores, [model.id]: nextScore(scoreOf(model, scores), event) } });
    }
}), {
    name: STORAGE_KEYS.modelStats,
    storage: modelStatsStorage,
    skipHydration: true
}));
