import { create } from "zustand";

import { createJSONStorage, persist, StateStorage } from "zustand/middleware";

import { createMemoryStorage } from "@/lib/createMemoryStorage";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import { setOnboardingCompleteCookie } from "@/core/auth/auth.constants";

import {LOCALE_META, type LanguagePreference, LOCALES, localeFromTag} from "@/locales/registry";

export type { LanguagePreference } from "@/locales/registry";

interface SettingsStoreState {

    // Appearance
    selectedLanguage: LanguagePreference;

    // Privacy
    allowOptionalCookies: boolean;
    allowAnalytics: boolean;
    allowLocalStorage: boolean;
    allowServerSync: boolean;

    // Setters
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
const LANGUAGE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

// picked language lives in the nutree_language so the proxy can render it in correct lang on server.
function readLanguage(): LanguagePreference {
    if (typeof document === "undefined") {
        return "Default";
    }

    const cookies = document.cookie.split("; ");
    const languageCookie = cookies.find((cookie) => cookie.startsWith(STORAGE_KEYS.language + "="));
    const tag = languageCookie?.split("=")[1];

    return localeFromTag(tag) ?? "Default";
}

function writeLanguageCookie(tag: string, maxAge: number): void {
    document.cookie = [
        STORAGE_KEYS.language + "=" + tag,
        "path=/",
        "SameSite=Lax",
        "Secure",
        "max-age=" + maxAge,
    ].join("; ");
}

// Zustand store
export const useSettingsStore = create<SettingsStoreState>()(
    persist(
        (set) => ({
            selectedLanguage: readLanguage(),
            allowOptionalCookies: false,
            allowAnalytics: false,
            allowLocalStorage: false,
            allowServerSync: false,

            setSelectedLanguage: (language) => {
                if ( language === "Default" ) {
                    writeLanguageCookie("", 0);

                } else {
                    writeLanguageCookie(LOCALE_META[language].tag, LANGUAGE_COOKIE_MAX_AGE);
                }

                set({selectedLanguage: language});
                window.location.reload();
            },
            setAllowOptionalCookies: (allow: boolean) => {set({allowOptionalCookies: allow});
            },
            setAllowAnalytics: (allow: boolean) => set({allowAnalytics: allow}),
            setAllowLocalStorage: (allow) => {
                if(!allow && typeof window !== "undefined") {
                    try {
                        window.localStorage?.removeItem(STORAGE_KEYS.settings);
                        window.localStorage?.removeItem(STORAGE_KEYS.apiKeys);
                        window.localStorage?.removeItem(STORAGE_KEYS.user);
                        window.localStorage?.removeItem(STORAGE_KEYS.map);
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
            name: STORAGE_KEYS.settings,
            storage: settingsStorage,

            partialize: (state) => ({
                allowOptionalCookies: state.allowOptionalCookies,
                allowAnalytics: state.allowAnalytics,
                allowLocalStorage: state.allowLocalStorage,
                allowServerSync: state.allowServerSync,
            }),

            merge: (persistedState, currentState) => ({
                ...currentState,
                ...(persistedState as Partial<SettingsStoreState>),
                selectedLanguage: currentState.selectedLanguage,
                isSettingsDialogOpened: false
            })

        }
    )
)