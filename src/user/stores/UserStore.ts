import {create} from "zustand";
import {createJSONStorage, persist, StateStorage} from "zustand/middleware";
import {createMemoryStorage} from "@/utils/Storage";
import {useSettingsStore} from "@/settings/stores/SettingsStore";

const PERSIST_KEY = "user-store";

export type UserGender = "male" | "female";

export type ActivityLevel = "sedentary" | "light" | "moderate" | "active" | "very_active";

export type WeightGoal = "lose" | "maintain" | "gain";

export type NutritionGoal = "healthy" | "sustainable" | "cheap";

export type NutritionPreference = "vegetarian" | "vegan" | "pescetarian" | "gluten-free" | "dairy-free";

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
    nutritionPreferences: NutritionPreference[],
    weeklyBudget: number | null,
    householdSize: number | null,
}

interface UserActions {
    setProfile: (profile: Partial<UserProfile>) => void;
    resetProfile: () => void;
    setOnboardingComplete: (value: boolean) => void;
}

export interface UserStoreState extends UserProfile, UserActions {
    onboardingComplete: boolean;
}

const initialState: UserProfile = {
    name: null,
    age: null,
    gender: null,

    weight: null,
    height: null,
    activityLevel: null,

    selectedWeightGoal: null,
    nutritionGoals: [],
    nutritionPreferences: [],
    weeklyBudget: null,
    householdSize: null,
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
                } catch {
                    console.log("[!] Failed to clear localStorage - user might have blocked localStorage access");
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
            onboardingComplete: false,
            setProfile: (profile) => set((state) => ({...state, ...profile})),
            resetProfile: () => set({...initialState}),
            setOnboardingComplete: (value) => {
                if (typeof document !== "undefined") {
                    document.cookie = `onboarding_complete=${value}; path=/; SameSite=Lax`;
                }
                set({ onboardingComplete: value });
            },
        }),
        {
            name: PERSIST_KEY,
            storage: userStorage,
            onRehydrateStorage: () => (state) => {
                if (state?.onboardingComplete && typeof document !== "undefined") {
                    const hasCookie = document.cookie.split(';').some(c => c.trim().startsWith('onboarding_complete=true'));
                    if (!hasCookie) {
                        document.cookie = `onboarding_complete=true; path=/; SameSite=Lax`;
                    }
                }
            },
        }
    )
)