import {create} from "zustand";
import {createJSONStorage, persist, StateStorage} from "zustand/middleware";
import {createMemoryStorage} from "@/utils/Storage";
import {useSettingsStore} from "@/settings/stores/SettingsStore";

const PERSIST_KEY = "user-store";

export type UserGender = "male" | "female";

export interface UserProfile {
    name: string | null,
    weight: number | null,
    height: number | null,
    targetWeight: number | null,
    gender: UserGender | null,
    age: number | null,
}

interface UserActions {
    setProfile: (profile: Partial<UserProfile>) => void;
    resetProfile: () => void;
}

export interface UserStoreState extends UserProfile, UserActions {}

const initialState: UserProfile = {
    name: null,
    weight: null,
    height: null,
    targetWeight: null,
    gender: null,
    age: null,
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
            setProfile: (profile) => set({...initialState, ...profile}),
            resetProfile: () => set({...initialState}),
        }),
        {
            name: PERSIST_KEY,
            storage: userStorage,
        }
    )
)