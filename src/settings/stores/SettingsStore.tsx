"use client";

import { create } from "zustand";

import languages from "@/data/languages.json"
import {createJSONStorage, persist, StateStorage} from "zustand/middleware";
import {API_KEY_STORE_PERSIST_KEY} from "@/core/llm/stores/APIKeyStore";

export type LanguageKey = keyof typeof languages;
export type DisplayModeKey = "dark" | "light";

const PERSIST_KEY = "settings-store";

interface SettingsStoreState {

    // Appearance
    selectedDisplayMode : DisplayModeKey;
    selectedLanguage: LanguageKey

    // Privacy
    allowOptionalCookies: boolean;
    allowAnalytics: boolean;
    allowLocalStorage: boolean;

    // Setters
    setSelectedDisplayMode: (displayMode: DisplayModeKey) => void;
    setSelectedLanguage: (language: LanguageKey) => void;

    setAllowOptionalCookies: (allow: boolean) => void;
    setAllowAnalytics: (allow: boolean) => void;
    setAllowLocalStorage: (allow: boolean) => void;

    // Settings Dialog
    // do we even need this lol?
    isSettingsDialogOpened: boolean;

    setSettingsDialogOpened: () => void;
    setSettingsDialogClosed: () => void;

}

export const LANGUAGES = Object.entries(languages).map(([value, label]) => ({
    value: value as LanguageKey,
    label: label
}))

export function getEffectiveDisplayModeBool(displayMode: DisplayModeKey) {
    if (displayMode === "dark") return true;
    if (displayMode === "light") return false;

    // does this even work lol?
    if (typeof window !== "undefined" && window.matchMedia) {
        return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }

    return false;

}

// StateStorage without localStorage, used as fallback
function createMemoryStorage(): StateStorage {

    const memory = new Map<string, string>();

    return {
        getItem: (name) => memory.get(name) ?? null,
        setItem: (name, value) => {
            memory.set(name, value);
        },

        removeItem: (name) => {
            memory.delete(name);
        }
    }
}

// StateStorage that conditionally uses localStorage based on user consent and availability
function createConditionalStorage(): StateStorage {
    const memory = createMemoryStorage();

    const canUseLocalStorage = typeof window !== "undefined" && typeof window.localStorage !== "undefined";

    const isAllowedToStoreLocally = () => useSettingsStore.getState().allowLocalStorage;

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

const settingsStorage = createJSONStorage(() => createConditionalStorage());

// Zustand store
export const useSettingsStore = create<SettingsStoreState>()(
    persist(
        (set) => ({
            selectedDisplayMode: "dark",
            selectedLanguage: Object.keys(languages)[0] as LanguageKey,
            allowOptionalCookies: false,
            allowAnalytics: false,
            allowLocalStorage: false,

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

                    } catch {
                        console.log("[!] Failed to clear localStorage");

                    }
                    set({allowLocalStorage: false});

                } else {
                    set({allowLocalStorage: true});
                }
            },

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
                allowLocalStorage: state.allowLocalStorage
            }),

            merge: (persistedState, currentState) => ({
                ...currentState,
                ...(persistedState as Partial<SettingsStoreState>),
                isSettingsDialogOpened: false
            })

        }
    )
)