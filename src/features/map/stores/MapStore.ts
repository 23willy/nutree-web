import {create} from "zustand";
import {createJSONStorage, persist} from "zustand/middleware";

import {createConditionalStorage} from "@/lib/createMemoryStorage";
import {STORAGE_KEYS} from "@/lib/storageKeys";

import {useSettingsStore} from "@/features/settings/stores/SettingsStore";

import {SuperMarket, SupermarketFilters} from "@/features/map/types/supermarket";
import { type City } from "@/features/map/types/city";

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

const isAllowedToStoreLocally = () => useSettingsStore.getState().allowLocalStorage;
const mapStorage = createJSONStorage(() => createConditionalStorage(isAllowedToStoreLocally));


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