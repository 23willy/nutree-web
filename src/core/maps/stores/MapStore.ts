import {create} from "zustand";
import {createJSONStorage, persist, StateStorage} from "zustand/middleware";
import {createMemoryStorage} from "@/utils/Storage";
import {useSettingsStore} from "@/settings/stores/SettingsStore";

interface MapStoreState {

}

const PERSIST_KEY = "mapStore";

const mapStore = createJSONStorage(() => createConditionalStorage());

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


export const useMapStore = create<MapStoreState>()(
    persist(
        (set) => ({

        }),
        {
            name: PERSIST_KEY,
            storage: mapStore
        }
    )
)