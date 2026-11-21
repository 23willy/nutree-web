import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { createConditionalStorage } from "@/lib/createMemoryStorage";

import { STORAGE_KEYS } from "@/lib/storageKeys";

import { ChatRecipe } from "@/core/chat/chat.schema";
import { useSettingsStore } from "@/core/settings/stores/SettingsStore";

export interface Recipe extends ChatRecipe {
    id: string;
}

interface RecipeStoreState {
    recipes: Recipe[];

    saveRecipe: (id: string, recipe: ChatRecipe) => void;
    removeRecipe: (id: string) => void;
    restoreRecipe: (recipe: Recipe, index: number) => void;
    renameRecipe: (id: string, name: string) => void;
}

const isAllowedToStoreLocally = () => useSettingsStore.getState().allowLocalStorage;
const recipeStorage = createJSONStorage(() => createConditionalStorage(isAllowedToStoreLocally));

export const useRecipeStore = create<RecipeStoreState>()(persist((set, get) => ({
    recipes: [],

    saveRecipe: (id, recipe) => {
        set({ recipes: [{ ...recipe, id }, ...get().recipes] });
    },
    removeRecipe: (id) => {
        set({ recipes: get().recipes.filter((recipe) => recipe.id !== id) });
    },
    restoreRecipe: (recipe, index) => {
        set({ recipes: get().recipes.toSpliced(index, 0, recipe) });
    },
    renameRecipe: (id, name) => {
        set({ recipes: get().recipes.map((recipe) => (recipe.id === id ? { ...recipe, name } : recipe)) });
    }
}), {
    name: STORAGE_KEYS.recipes,
    storage: recipeStorage,
    skipHydration: true
}));