"use client";

import { useRecipeStore } from "../stores/RecipeStore";

export function useDeleteRecipe() {
    const removeRecipe = useRecipeStore((s) => s.removeRecipe);
    return (id: string) => removeRecipe(id);
}