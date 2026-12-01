import {create} from "zustand";
import {UserProfile} from "@/features/user/stores/UserStore";
import {City, DEFAULT_CITY} from "@/features/map/types/city";
import {LLMProvider} from "@/features/llm/types/providers";

interface OnboardingSpecificData {
    selectedCity: City | null,
    userLocation: [number, number] | null,
    radius: number,
    preferredSupermarketChains: string[],
    apiKey: string | null, // TODO: proper typification + validation with existing approach
    llmProvider: LLMProvider | null,
    allowServerSync: boolean
}

export type OnboardingData = Partial<UserProfile> & OnboardingSpecificData;

interface OnboardingActions {
    set: (data: Partial<OnboardingData>) => void
    reset: () => void
}

const initialState: OnboardingData = {
    // UserProfile data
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

    // Onboarding specific data
    selectedCity: DEFAULT_CITY,
    userLocation: null,
    radius: 5,
    preferredSupermarketChains: [],

    apiKey: null,
    llmProvider: null,

    // Storage perms
    allowServerSync: false
}

export const useOnboardingStore = create<OnboardingData & OnboardingActions>()(
    (set) => ({
        ...initialState,
        set: (data) => set((state) => ({...state, ...data})),
        reset: () => set({ ...initialState }),
    })

)