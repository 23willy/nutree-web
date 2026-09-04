import { create } from "zustand";

import { createJSONStorage, persist, StateStorage } from "zustand/middleware";

import { API_KEY_STORE_PERSIST_KEY } from "@/core/llm/constants";
import { createMemoryStorage } from "@/lib/createMemoryStorage";
import { setOnboardingCompleteCookie } from "@/core/auth/auth.constants";

import { LOCALE_META, type LanguagePreference, LOCALES } from "@/locales/registry";

export type { LanguagePreference } from "@/locales/registry";
export type DisplayModeKey = "dark" | "light";

const PERSIST_KEY = "settings-store";

interface SettingsStoreState {

    // Appearance
    selectedDisplayMode : DisplayModeKey;
    selectedLanguage: LanguagePreference;

    // Privacy
    allowOptionalCookies: boolean;
    allowAnalytics: boolean;
    allowLocalStorage: boolean;
    allowServerSync: boolean;

    // Setters
    setSelectedDisplayMode: (displayMode: DisplayModeKey) => void;
    setSelectedLanguage: (language: LanguagePreference) => void;

    setAllowOptionalCookies: (allow: boolean) => void;
    setAllowAnalytics: (allow: boolean) => void;
    setAllowLocalStorage: (allow: boolean) => void;
    setAllowServerSync: (allow: boolean) => void;

    // Settings Dialog
    // do we even need this lol?
    isSettingsDialogOpened: boolean;

    setSettingsDialogOpened: () => void;
    setSettingsDialogClosed: () => void;

}

export type LanguageOption = {
    value: LanguagePreference;
    label: string
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
    {
        value: "Default",
        label: "Default"
    },
    ...LOCALES.map((locale) => ({ value: locale, label: LOCALE_META[locale].endonym }))
]

export function getEffectiveDisplayModeBool(displayMode: DisplayModeKey) {
    if (displayMode === "dark") return true;
    if (displayMode === "light") return false;

    // does this even work lol?
    if (typeof window !== "undefined" && window.matchMedia) {
        return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }

    return false;

}

// StateStorage that conditionally uses localStorage based on user consent and availability
export function createConditionalStorage(): StateStorage {
    const memory = createMemoryStorage();

    const isAllowedToStoreLocally = () => useSettingsStore.getState().allowLocalStorage;

    const canUseLocalStorage = typeof window !== "undefined" && typeof window.localStorage !== "undefined";

    return {
        getItem: (name) => {
            if(canUseLocalStorage) {
                const value = window.localStorage.getItem(name);
                if(value !== null) return value;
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
                    console.warn("[SettingsStore] Failed to clear localStorage — storage may be blocked:", error);
                }
            }

        }
    }

}

const settingsStorage = createJSONStorage(() => createConditionalStorage());

// Zustand store
export const useSettingsStore = create<SettingsStoreState>()(
    persist(
        (set) => ({
            selectedDisplayMode: "dark",
            selectedLanguage: "Default",
            allowOptionalCookies: false,
            allowAnalytics: false,
            allowLocalStorage: false,
            allowServerSync: false,

            setSelectedDisplayMode: (displayMode) => set({selectedDisplayMode: displayMode}),
            setSelectedLanguage: (language) => set({selectedLanguage: language}),
            setAllowOptionalCookies: (allow: boolean) => {set({allowOptionalCookies: allow});
            },
            setAllowAnalytics: (allow: boolean) => set({allowAnalytics: allow}),
            setAllowLocalStorage: (allow) => {
                if(!allow && typeof window !== "undefined") {
                    try {
                        window.localStorage?.removeItem(PERSIST_KEY);
                        window.localStorage?.removeItem(API_KEY_STORE_PERSIST_KEY);
                        // TODO: import persist keys from UserStore/MapStore once circular dep is resolved
                        window.localStorage?.removeItem("user-store");
                        window.localStorage?.removeItem("mapStore");
                        setOnboardingCompleteCookie(false);
                    } catch (error) {
                        console.warn("[SettingsStore] Failed to remove localStorage keys on opt-out:", error);
                    }
                    set({allowLocalStorage: false, allowServerSync: false});
                } else {
                    set({allowLocalStorage: true});
                }
            },
            setAllowServerSync: (allow: boolean) => set({allowServerSync: allow}),

            // Settings Dialog booleans

            isSettingsDialogOpened: false,

            setSettingsDialogOpened: () => set({isSettingsDialogOpened: true}),
            setSettingsDialogClosed: () => set({isSettingsDialogOpened: false}),
            }),
        {
            name: PERSIST_KEY,
            storage: settingsStorage,

            partialize: (state) => ({
                selectedDisplayMode: state.selectedDisplayMode,
                selectedLanguage: state.selectedLanguage,
                allowOptionalCookies: state.allowOptionalCookies,
                allowAnalytics: state.allowAnalytics,
                allowLocalStorage: state.allowLocalStorage,
                allowServerSync: state.allowServerSync,
            }),

            merge: (persistedState, currentState) => ({
                ...currentState,
                ...(persistedState as Partial<SettingsStoreState>),
                isSettingsDialogOpened: false
            })

        }
    )
)