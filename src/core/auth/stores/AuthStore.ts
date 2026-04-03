import { create } from "zustand";
import { Models } from "appwrite";

interface AuthStoreState {
    current: Models.User<Models.Preferences> | null;
    loading: boolean;
    setCurrent: (user: Models.User<Models.Preferences> | null) => void;
    setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthStoreState>()((set) => ({
    current: null,
    loading: true,
    setCurrent: (user) => set({ current: user }),
    setLoading: (loading) => set({ loading }),
}));