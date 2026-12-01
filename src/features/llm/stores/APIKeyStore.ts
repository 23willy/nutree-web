import { createJSONStorage, persist } from "zustand/middleware";
import { useSettingsStore } from "@/features/settings/stores/SettingsStore";

import type { LLMProvider } from "@/features/llm/types/providers";
import React from "react";
import {create} from "zustand";
import { STORAGE_KEYS } from "@/lib/storageKeys";

interface APIKeyStoreState {
    apiKeys: Partial<Record<LLMProvider, string>>;
    setAPIKey: (provider: LLMProvider, key: string) => void;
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
        const raw = localStorage.getItem(STORAGE_KEYS.settings);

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

const memoryStorage = new Map<string, string>;

export const useAPIKeyStore = create<APIKeyStoreState>()(
    persist(
        (set, get) => ({
            apiKeys: {},

            setAPIKey: (provider, key) => {
                set((state) => ({
                    apiKeys: {
                        ...state.apiKeys,
                        [provider]: key
                    }
                }));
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
            name: STORAGE_KEYS.apiKeys,
            storage: createJSONStorage(() => ({
                getItem: (key) => {
                    if (!isLocalStorageAllowed()) {
                        return memoryStorage.get(key) ?? null;
                    }

                    return localStorage.getItem(key);
                },
                setItem: (key, value) => {
                    if (!isLocalStorageAllowed()) {
                        memoryStorage.set(key, value);
                        return;
                    }

                    localStorage.setItem(key, value);
                },
                removeItem: (key) => {
                    memoryStorage.delete(key);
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
                localStorage.removeItem(STORAGE_KEYS.apiKeys);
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
