import { createJSONStorage, persist } from "zustand/middleware";
import { useSettingsStore } from "@/core/settings/stores/SettingsStore";

import type { LLMProvider } from "@/core/llm/types/providers";
import React from "react";
import {create} from "zustand";
import { API_KEY_STORE_PERSIST_KEY } from "@/core/llm/constants";

const SETTINGS_STORE_PERSIST_KEY = "settings-store";

// Note: ai-spaghetticodeslob included, since this hydration race condition otherwise would have ended me lol

interface APIKeyStoreState {
    apiKeys: Partial<Record<LLMProvider, string>>;
    setAPIKey: (provider: LLMProvider, key: string) => boolean;
    removeAPIKey: (provider: LLMProvider) => void;
    clearAllAPIKeys: () => void;
    getAPIKey: (provider: LLMProvider) => string | undefined;
}

function isLocalStorageAllowed() {
    if (useSettingsStore.getState().allowLocalStorage) {
        return true;
    }

    if (typeof window === "undefined") {
        return false;
    }

    try {
        const raw = localStorage.getItem(SETTINGS_STORE_PERSIST_KEY);

        if (!raw) {
            return false;
        }

        const parsed = JSON.parse(raw);
        return parsed?.state?.allowLocalStorage === true;
    } catch (error) {
        console.warn("[APIKeyStore] Failed to read localStorage permission state:", error);
        return false;
    }
}

export const useAPIKeyStore = create<APIKeyStoreState>()(
    persist(
        (set, get) => ({
            apiKeys: {},

            setAPIKey: (provider, key) => {
                if (!isLocalStorageAllowed()) {
                    return false;
                }
                set((state) => ({
                    apiKeys: {
                        ...state.apiKeys,
                        [provider]: key
                    }
                }));
                return true;
            },

            getAPIKey: (provider) => get().apiKeys[provider],

            removeAPIKey: (provider) =>
                set((state) => {
                    const updated = { ...state.apiKeys };
                    delete updated[provider];
                    return { apiKeys: updated };
                }),

            clearAllAPIKeys: () => set({ apiKeys: {} }),
        }),
        {
            name: API_KEY_STORE_PERSIST_KEY,
            storage: createJSONStorage(() => ({
                getItem: (key) => {
                    if (!isLocalStorageAllowed()) {
                        return null;
                    }

                    return localStorage.getItem(key);
                },
                setItem: (key, value) => {
                    if (!isLocalStorageAllowed()) {
                        return;
                    }

                    localStorage.setItem(key, value);
                },
                removeItem: (key) => {
                    localStorage.removeItem(key);
                },
            })),
        }
    )
);

export function useAPIKeySyncWithPermissions() {
    const clearAllAPIKeys = useAPIKeyStore((state) => state.clearAllAPIKeys);

    React.useEffect(() => {
        const applyPermission = (allowLocalStorage: boolean) => {
            if (!allowLocalStorage) {
                localStorage.removeItem(API_KEY_STORE_PERSIST_KEY);
                clearAllAPIKeys();
                return;
            }

            useAPIKeyStore.persist?.rehydrate?.();
        };

        applyPermission(isLocalStorageAllowed());

        const unsubscribeSettings = useSettingsStore.subscribe((state, prevState) => {
            if (state.allowLocalStorage !== prevState.allowLocalStorage) {
                applyPermission(state.allowLocalStorage);
            }
        });

        const unsubscribeHydration =
            useSettingsStore.persist?.onFinishHydration?.((state) => {
                applyPermission(state.allowLocalStorage);
            }) ?? (() => {});

        return () => {
            unsubscribeSettings();
            unsubscribeHydration();
        };
    }, [clearAllAPIKeys]);
}
