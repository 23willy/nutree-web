// StateStorage without localStorage, used as fallback
import { StateStorage } from "zustand/middleware";

export function createMemoryStorage(): StateStorage {

    const memory = new Map<string, string>();

    return {
        getItem: (name) => memory.get(name) ?? null,
        setItem: (name, value) => memory.set(name, value),
        removeItem: (name) => memory.delete(name)
    }
}

export function createConditionalStorage(isAllowedToStoreLocally: () => boolean): StateStorage {
    const memory = createMemoryStorage();
    const canUseLocalStorage = typeof window !== "undefined" && typeof window.localStorage !== "undefined";

    return {
        getItem: (name) => {
            if (canUseLocalStorage) {
                const value = window.localStorage.getItem(name);

                if (value !== null) {
                    return value;
                }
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

            if(!canUseLocalStorage) {
                return;
            }

            try {
                window.localStorage.removeItem(name);
            } catch (error) {
                console.warn("[storage] Failed to clear " + name + " from localStorage:", error);
            }
        }
    }
}

