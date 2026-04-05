import { create } from "zustand";

export interface AuthUser {
    $id: string;
    name: string;
    email: string;
}

interface AuthStoreState {
    current: AuthUser | null;
    loading: boolean;
    setCurrent: (user: AuthUser | null) => void;
    setLoading: (loading: boolean) => void;
}

export const useAuthStore = create<AuthStoreState>()((set) => ({
    current: null,
    loading: true,
    setCurrent: (user) => set({ current: user }),
    setLoading: (loading) => set({ loading }),
}));