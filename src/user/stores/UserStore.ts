import {create} from "zustand";
import {createJSONStorage, persist, StateStorage} from "zustand/middleware";
import {createMemoryStorage} from "@/lib/createMemoryStorage";
import {useSettingsStore} from "@/core/settings/stores/SettingsStore";
import {setOnboardingCompleteCookie} from "@/core/auth/auth.constants";
import {STORAGE_KEYS} from "@/lib/storageKeys";

export type UserGender = "male" | "female" | "other";

export const ACTIVITY_LEVELS = ["sedentary", "light", "moderate", "active", "very_active"] as const;
export type ActivityLevel = typeof ACTIVITY_LEVELS[number];

export const WEIGHT_GOALS = ["lose", "maintain", "gain"] as const;
export type WeightGoal = typeof WEIGHT_GOALS[number];

export const NUTRITION_GOALS = ["healthy", "sustainable", "high-protein", "low-carb"] as const;
export type NutritionGoal = typeof NUTRITION_GOALS[number];

export const DIETS = ["omnivore", "pescetarian", "vegetarian", "vegan"] as const;
export type Diet = typeof DIETS[number];

// built-in foods are stored by their english key, custom ones as typed.
export interface FoodPreferences {
    love: string[],
    ratherNot: string[],
    never: string[],
}

export const MAX_SERVINGS = 6;

export interface UserProfile {
    // Personal Information / About you
    name: string | null,
    age: number | null,
    gender: UserGender | null,

    // Health Information / Your Body
    weight: number | null,
    height: number | null,
    activityLevel: ActivityLevel | null,

    // Nutrition Goals and Preferences / Your Goals and Preferences
    selectedWeightGoal: WeightGoal | null,
    nutritionGoals: NutritionGoal[],
    diet: Diet | null,
    foodPreferences: FoodPreferences,
    servings: number | null,
    weeklyBudget: number | null,
}

interface UserActions {
    setProfile: (profile: Partial<UserProfile>) => void;
    resetProfile: () => void;
    setOnboardingComplete: (value: boolean) => void;
}

export interface UserStoreState extends UserProfile, UserActions {}

const initialState: UserProfile = {
    name: null,
    age: null,
    gender: null,

    weight: null,
    height: null,
    activityLevel: null,

    selectedWeightGoal: null,
    nutritionGoals: [],
    diet: null,
    foodPreferences: { love: [], ratherNot: [], never: [] },
    servings: null,
    weeklyBudget: null,
}

// StateStorage that conditionally uses localStorage based on user consent and availability
export function createConditionalStorage(): StateStorage {
    const memory = createMemoryStorage();

    const isAllowedToStoreLocally = () => useSettingsStore.getState().allowLocalStorage;

    const canUseLocalStorage = typeof window !== "undefined" && typeof window.localStorage !== "undefined";

    return {
        getItem: (name) => {
            if(canUseLocalStorage && isAllowedToStoreLocally()) {
                return window.localStorage.getItem(name);
            }
            return memory.getItem(name);

        },

        setItem: (name, value) => {
            if(canUseLocalStorage && isAllowedToStoreLocally()) {
                window.localStorage.setItem(name, value);
                return;
            }
            memory.setItem(name, value);

        },

        removeItem: (name) => {
            memory.removeItem(name);

            if(canUseLocalStorage) {
                try {
                    window.localStorage.removeItem(name);
                } catch (error) {
                    console.warn("[UserStore] Failed to clear localStorage — storage may be blocked:", error);
                }
            }
        }
    }
}

const userStorage = createJSONStorage(() => createConditionalStorage());

export const useUserStore = create<UserStoreState>()(
    persist(
        (set) => ({
            ...initialState,
            setProfile: (profile) => set((state) => ({...state, ...profile})),
            resetProfile: () => set({...initialState}),
            setOnboardingComplete: (value) => setOnboardingCompleteCookie(value),
        }),
        {
            name: STORAGE_KEYS.user,
            storage: userStorage,
        }
    )
)