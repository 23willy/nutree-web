import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { OAuthProvider } from "appwrite";
import { account } from "@/core/auth/appwrite";
import { useAuthStore, type AuthUser } from "@/core/auth/stores/AuthStore";
import { useUserStore } from "@/user/stores/UserStore";
import { useMapStore } from "@/core/maps/stores/MapStore";
import { useAPIKeyStore } from "@/core/llm/stores/APIKeyStore";
import { clearOnboardingCompleteCookie, PROTECTED_ROUTES, ONBOARDING_ROUTES } from "@/core/auth/auth.constants";
import { useBoardStore } from "@/board/stores/BoardStore";

// returns true if the session was valid
async function getCurrentUser(signal: AbortSignal): Promise<boolean> {
    const { setCurrent, setLoading } = useAuthStore.getState();
    try {
        const response = await fetch("/api/auth/me", { signal });
        if (!response.ok) {
            setCurrent(null);
            return false;
        }
        const user: AuthUser = await response.json();
        setCurrent(user);
        return true;
    } catch (error) {
        // Aborted on unmount/bfcache — a newer check owns the state now.
        if (signal.aborted) return false;
        console.warn("[useAuth] Failed to get current user:", error);
        setCurrent(null);
        return false;
    } finally {
        if (!signal.aborted) setLoading(false);
    }
}

function requiresAuth(pathname: string): boolean {
    return PROTECTED_ROUTES.some((route) => pathname.startsWith(route))
        || ONBOARDING_ROUTES.some((route) => pathname.startsWith(route));
}

export function useAuth() {
    const current = useAuthStore((state) => state.current);
    const loading = useAuthStore((state) => state.loading);
    const { setCurrent } = useAuthStore.getState();
    const router = useRouter();
    const pathname = usePathname();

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
        router.push("/onboarding");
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
        useBoardStore.getState().reset();
        clearOnboardingCompleteCookie();
        setCurrent(null);
        router.push("/login");
    };

    useEffect(() => {
        const controller = new AbortController();
        getCurrentUser(controller.signal).then((authenticated) => {
            if (!controller.signal.aborted && !authenticated && requiresAuth(pathname)) {
                router.push("/login");
            }
        });
        return () => controller.abort();
        // Only re-check on mount — a session that dies mid-visit is caught on next navigation.
        // eslint-disable-next-line react-hooks/exhaustive-deps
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