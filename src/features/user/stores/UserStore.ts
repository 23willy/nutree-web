import {create} from "zustand";
import {createJSONStorage, persist} from "zustand/middleware";
import {createConditionalStorage} from "@/lib/createMemoryStorage";
import {useSettingsStore} from "@/features/settings/stores/SettingsStore";
import {setOnboardingCompleteCookie} from "@/features/auth/auth.constants";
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

const isAllowedToStoreLocally = () => useSettingsStore.getState().allowLocalStorage;
const userStorage = createJSONStorage(() => createConditionalStorage(isAllowedToStoreLocally));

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