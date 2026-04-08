import { create } from "zustand";

export interface Ingredient {
    id: string,
    name: string,
    ecoRating: number | null,
    defaultUnit: string,
}

interface IngredientsStoreState {
    ingredients: Ingredient[],
    selectedIngredient: Ingredient | null,

    setIngredients: (ingredients: Ingredient[]) => void;
    addIngredient: (ingredient: Ingredient) => void;
    updateIngredient: (id: string, patch: Partial<Omit<Ingredient, "id">>) => void;
    removeIngredient: (id: string) => void;
    setSelectedIngredient: (ingredient: Ingredient | null) => void;
    reset: () => void;
}

export const useIngredientsStore = create<IngredientsStoreState>()((set) => ({
    ingredients: [],
    selectedIngredient: null,

    setIngredients: (ingredients) => set({ ingredients }),
    addIngredient: (ingredient) =>
        set((state) => ({ ingredients: [...state.ingredients, ingredient] })),
    updateIngredient: (id, patch) =>
        set((state) => ({
            ingredients: state.ingredients.map((i) =>
                i.id === id ? { ...i, ...patch } : i
            ),
        })),
    removeIngredient: (id) =>
        set((state) => ({
            ingredients: state.ingredients.filter((i) => i.id !== id),
        })),
    setSelectedIngredient: (ingredient) => set({ selectedIngredient: ingredient }),
    reset: () => set({ ingredients: [], selectedIngredient: null }),
}))