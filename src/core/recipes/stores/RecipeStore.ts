import { create } from "zustand";

export interface RecipeIngredient {
    ingredientId: string;
    quantity: number;
    unit: string;
}

export interface Recipe {
    id: string;
    title: string;
    description: string | null;
    imageUrl: string | null;
    ingredients: RecipeIngredient[];
    popularityRank: number;
    prepTimeMinutes: number | null;
    cookTimeMinutes: number | null;
    servings: number | null;
    tags: string[];
}

interface RecipeStoreState {
    recipes: Recipe[];
    selectedRecipe: Recipe | null;
    isLoading: boolean;
    error: string | null;

    setRecipes: (recipes: Recipe[]) => void;
    addRecipe: (recipe: Recipe) => void;
    updateRecipe: (id: string, patch: Partial<Omit<Recipe, "id">>) => void;
    removeRecipe: (id: string) => void;
    setSelectedRecipe: (recipe: Recipe | null) => void;
    setLoading: (loading: boolean) => void;
    setError: (error: string | null) => void;
    reset: () => void;
}

export const useRecipeStore = create<RecipeStoreState>()((set) => ({
    recipes: [],
    selectedRecipe: null,
    isLoading: false,
    error: null,

    setRecipes: (recipes) => set({ recipes }),
    addRecipe: (recipe) =>
        set((state) => ({ recipes: [...state.recipes, recipe] })),
    updateRecipe: (id, patch) =>
        set((state) => ({
            recipes: state.recipes.map((r) =>
                r.id === id ? { ...r, ...patch } : r
            ),
        })),
    removeRecipe: (id) =>
        set((state) => ({
            recipes: state.recipes.filter((r) => r.id !== id),
        })),
    setSelectedRecipe: (recipe) => set({ selectedRecipe: recipe }),
    setLoading: (loading) => set({ isLoading: loading }),
    setError: (error) => set({ error }),
    reset: () => set({ recipes: [], selectedRecipe: null, isLoading: false, error: null }),
}));
