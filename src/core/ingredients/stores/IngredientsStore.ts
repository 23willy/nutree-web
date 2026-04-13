import { create } from "zustand";

export interface Ingredient {
    id: string,
    name: string,
    ecoRating: number | null,
    defaultUnit: string,
}

// ─── Seed data ────────────────────────────────────────────────────────────────

const SEED_INGREDIENTS: Ingredient[] = [
    { id: "ing-1",  name: "Tomatoes",       ecoRating: 4, defaultUnit: "g"     },
    { id: "ing-2",  name: "Butter",         ecoRating: 2, defaultUnit: "g"     },
    { id: "ing-3",  name: "Olive Oil",      ecoRating: 3, defaultUnit: "tbsp"  },
    { id: "ing-4",  name: "Garlic",         ecoRating: 5, defaultUnit: "clove" },
    { id: "ing-5",  name: "Pecorino",       ecoRating: 3, defaultUnit: "g"     },
    { id: "ing-6",  name: "Pasta",          ecoRating: 3, defaultUnit: "g"     },
    { id: "ing-7",  name: "Eggs",           ecoRating: 3, defaultUnit: "piece" },
    { id: "ing-8",  name: "Pancetta",       ecoRating: 1, defaultUnit: "g"     },
    { id: "ing-9",  name: "Onion",          ecoRating: 5, defaultUnit: "piece" },
    { id: "ing-10", name: "Chicken Breast", ecoRating: 2, defaultUnit: "g"     },
    { id: "ing-11", name: "Flour",          ecoRating: 4, defaultUnit: "g"     },
    { id: "ing-12", name: "Milk",           ecoRating: 2, defaultUnit: "ml"    },
    { id: "ing-13", name: "Salt",           ecoRating: 5, defaultUnit: "pinch" },
    { id: "ing-14", name: "Black Pepper",   ecoRating: 5, defaultUnit: "pinch" },
    { id: "ing-15", name: "Lemon",          ecoRating: 4, defaultUnit: "piece" },
];

// ─── Store ────────────────────────────────────────────────────────────────────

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
    ingredients: SEED_INGREDIENTS,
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
    reset: () => set({ ingredients: SEED_INGREDIENTS, selectedIngredient: null }),
}))