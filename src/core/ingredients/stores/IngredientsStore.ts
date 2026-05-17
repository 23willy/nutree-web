import { create } from "zustand";

export interface Ingredient {
    id: string;
    name: string;
    defaultUnit: string;
}

// ─── Seed data ────────────────────────────────────────────────────────────────

const SEED_INGREDIENTS: Ingredient[] = [
    { id: "ing-1",  name: "Tomatoes",       defaultUnit: "g"     },
    { id: "ing-2",  name: "Butter",         defaultUnit: "g"     },
    { id: "ing-3",  name: "Olive Oil",      defaultUnit: "tbsp"  },
    { id: "ing-4",  name: "Garlic",         defaultUnit: "clove" },
    { id: "ing-5",  name: "Pecorino",       defaultUnit: "g"     },
    { id: "ing-6",  name: "Pasta",          defaultUnit: "g"     },
    { id: "ing-7",  name: "Eggs",           defaultUnit: "piece" },
    { id: "ing-8",  name: "Pancetta",       defaultUnit: "g"     },
    { id: "ing-9",  name: "Onion",          defaultUnit: "piece" },
    { id: "ing-10", name: "Chicken Breast", defaultUnit: "g"     },
    { id: "ing-11", name: "Flour",          defaultUnit: "g"     },
    { id: "ing-12", name: "Milk",           defaultUnit: "ml"    },
    { id: "ing-13", name: "Salt",           defaultUnit: "pinch" },
    { id: "ing-14", name: "Black Pepper",   defaultUnit: "pinch" },
    { id: "ing-15", name: "Lemon",          defaultUnit: "piece" },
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