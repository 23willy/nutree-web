"use client";

import { useRecipeStore, type Recipe } from "../stores/RecipeStore";

export function useAddRecipe() {
    const addRecipe = useRecipeStore((s) => s.addRecipe);

    return (data: Omit<Recipe, "id">) => {
        addRecipe({ ...data, id: crypto.randomUUID() });
    };
}