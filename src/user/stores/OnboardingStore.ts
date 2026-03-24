import {create} from "zustand";
import {UserGender} from "@/user/stores/UserStore";

const PERSIST_KEY = "onboarding-store";

interface OnboardingStoreState {
    // Step 1 / About you
    name: string | null,
    age: number | null,
    gender: UserGender | null,

    // Step 2 / Your data
    height: number | null,
    weight: number | null,

    // TODO: can we do this based on the UserProfile interface + the setters for each Step + function for saving it to the UserStore?
}

export const useOnboardingStore = create<OnboardingStoreState>()(

)