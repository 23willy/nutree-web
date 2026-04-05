import { account } from "@/lib/appwrite";
import { OAuthProvider } from "appwrite";
import { useAuthStore, type AuthUser } from "@/core/auth/stores/AuthStore";
import { useUserStore } from "@/user/stores/UserStore";
import { useMapStore } from "@/core/maps/stores/MapStore";
import { useAPIKeyStore } from "@/core/llm/stores/APIKeyStore";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export function useAuth() {
    const current = useAuthStore((state) => state.current);
    const loading = useAuthStore((state) => state.loading);
    const { setCurrent, setLoading } = useAuthStore.getState();
    const router = useRouter();

    const register = async (email: string, password: string): Promise<void> => {
        const response = await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
        });
        if (!response.ok) {
            const { error } = await response.json();
            throw new Error(error ?? "Registration failed");
        }
        const user: AuthUser = await response.json();
        setCurrent(user);
        router.push("/dashboard");
    };

    const loginWithPassword = async (email: string, password: string): Promise<void> => {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
        });
        if (!response.ok) {
            const { error } = await response.json();
            throw new Error(error ?? "Login failed");
        }
        const user: AuthUser = await response.json();
        setCurrent(user);
        router.push("/dashboard");
    };

    const loginWithGoogle = async (): Promise<void> => {
        account.createOAuth2Token({
            provider: OAuthProvider.Google,
            success: `${window.location.origin}/api/auth/oauth/callback`,
            failure: `${window.location.origin}/login`,
        });
    };

    const logout = async (): Promise<void> => {
        await fetch("/api/auth/logout", { method: "POST" });
        useUserStore.getState().resetProfile();
        useUserStore.persist.clearStorage();
        useMapStore.getState().reset();
        useMapStore.persist.clearStorage();
        useAPIKeyStore.getState().clearAllAPIKeys();
        useAPIKeyStore.persist.clearStorage();
        setCurrent(null);
        router.push("/login");
    };

    const getCurrentUser = async () => {
        try {
            const response = await fetch("/api/auth/me");
            if (!response.ok) {
                setCurrent(null);
                return;
            }
            const user: AuthUser = await response.json();
            setCurrent(user);
        } catch (error) {
            console.warn("[useAuth] Failed to get current user:", error);
            setCurrent(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        getCurrentUser();
    }, []);

    return {
        current,
        loading,
        register,
        loginWithPassword,
        loginWithGoogle,
        logout,
    };
}