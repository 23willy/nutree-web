import { create } from "zustand";
import { Ingredient } from "@/core/ingredients/stores/IngredientsStore";
import { SuperMarket } from "@/core/maps/types/SuperMarket";

// TODO: fetch offers from API

export interface Offer {
    id: string;
    name: string;
    ingredient: Ingredient;
    price: number;
    quantity: number;
    unit: string;
    supermarket: SuperMarket;
    validFrom: string | null;
    validUntil: string | null;
}

interface OffersStoreState {
    offers: Offer[];
    selectedOffer: Offer | null;
    isLoading: boolean;
    error: string | null;

    setOffers: (offers: Offer[]) => void;
    addOffer: (offer: Offer) => void;
    updateOffer: (id: string, patch: Partial<Omit<Offer, "id">>) => void;
    removeOffer: (id: string) => void;
    setSelectedOffer: (offer: Offer | null) => void;
    setLoading: (loading: boolean) => void;
    setError: (error: string | null) => void;
    reset: () => void;
}

export const useOffersStore = create<OffersStoreState>()((set) => ({
    offers: [],
    selectedOffer: null,
    isLoading: false,
    error: null,

    setOffers: (offers) => set({ offers }),
    addOffer: (offer) =>
        set((state) => ({ offers: [...state.offers, offer] })),
    updateOffer: (id, patch) =>
        set((state) => ({
            offers: state.offers.map((o) =>
                o.id === id ? { ...o, ...patch } : o
            ),
        })),
    removeOffer: (id) =>
        set((state) => ({
            offers: state.offers.filter((o) => o.id !== id),
        })),
    setSelectedOffer: (offer) => set({ selectedOffer: offer }),
    setLoading: (loading) => set({ isLoading: loading }),
    setError: (error) => set({ error }),
    reset: () => set({ offers: [], selectedOffer: null, isLoading: false, error: null }),
}));
