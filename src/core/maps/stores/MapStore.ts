import {create} from "zustand";
import {createJSONStorage, persist, StateStorage} from "zustand/middleware";

import {createMemoryStorage} from "@/lib/createMemoryStorage";
import {STORAGE_KEYS} from "@/lib/storageKeys";

import {useSettingsStore} from "@/core/settings/stores/SettingsStore";

import {SuperMarket, SupermarketFilters} from "@/core/maps/types/SuperMarket";
import { type City } from "@/core/maps/types/City";

type BBox = [number, number, number, number];

interface MapStoreState {

    // Preferences (set during onboarding, persisted)
    preferredCity: City | null,
    preferredRadius: number,
    preferredSupermarketChains: string[],

    // Persisted
    supermarkets: SuperMarket[],
    lastBbox: BBox | null,
    userLocation: [number, number] | null,
    savedSupermarkets: SuperMarket[],

    // Session-only
    selectedSupermarket: SuperMarket | null,
    activeFilters: SupermarketFilters

    // Actions
    setPreferredCity: (city: City | null) => void;
    setPreferredRadius: (radius: number) => void;
    setPreferredSupermarketChains: (chains: string[]) => void;
    setSupermarkets: (supermarkets: SuperMarket[]) => void;
    setLastBbox: (bbox: BBox | null) => void;
    setUserLocation: (location: [number, number] | null) => void;
    setSelectedSupermarket: (supermarket: SuperMarket | null) => void;
    setActiveFilters: (filters: Partial<SupermarketFilters>) => void;
    toggleSavedSupermarket: (supermarket: SuperMarket) => void;
    clearSupermarkets: () => void;
    clearSavedSupermarkets: () => void;
    reset: () => void;
}

const mapStorage = createJSONStorage(() => createConditionalStorage());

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
                } catch (error) {
                    console.warn("[MapStore] Failed to clear localStorage — storage may be blocked:", error);
                }
            }

        }
    }

}


export const useMapStore = create<MapStoreState>()(
    persist(
        (set) => ({
            // Preferences (set during onboarding, persisted)
            preferredCity: null,
            preferredRadius: 5,
            preferredSupermarketChains: [],

            // Initial state
            supermarkets: [],
            lastBbox: null,
            userLocation: null,
            savedSupermarkets: [],
            selectedSupermarket: null,
            activeFilters: {},

            // Actions
            setPreferredCity: (city) => set({ preferredCity: city }),
            setPreferredRadius: (radius) => set({ preferredRadius: radius }),
            setPreferredSupermarketChains: (chains) => set({ preferredSupermarketChains: chains }),

            setSupermarkets: (supermarkets) => set({ supermarkets }),
            setLastBbox: (bbox) => set({ lastBbox: bbox }),
            setUserLocation: (location) => set({ userLocation: location }),
            setSelectedSupermarket: (supermarket) => set({ selectedSupermarket: supermarket }),
            setActiveFilters: (filters) =>
                set((state) => ({ activeFilters: { ...state.activeFilters, ...filters } })),
            toggleSavedSupermarket: (supermarket) =>
                set((state) => {
                    const exists = state.savedSupermarkets.some((s) => s.id === supermarket.id)
                    return {
                        savedSupermarkets: exists
                            ? state.savedSupermarkets.filter((s) => s.id !== supermarket.id)
                            : [...state.savedSupermarkets, supermarket],
                    }
                }),
            clearSupermarkets: () => set({ supermarkets: [] }),
            clearSavedSupermarkets: () => set({ savedSupermarkets: [] }),
            reset: () => set({
                preferredCity: null,
                preferredRadius: 5,
                preferredSupermarketChains: [],
                supermarkets: [],
                lastBbox: null,
                userLocation: null,
                savedSupermarkets: [],
                selectedSupermarket: null,
                activeFilters: {},
            }),
        }),
        {
            name: STORAGE_KEYS.map,
            storage: mapStorage,
            partialize: (state) => ({
                preferredCity: state.preferredCity,
                preferredRadius: state.preferredRadius,
                preferredSupermarketChains: state.preferredSupermarketChains,
                supermarkets: state.supermarkets,
                lastBbox: state.lastBbox,
                userLocation: state.userLocation,
                savedSupermarkets: state.savedSupermarkets,
            }),
        }
    )
)