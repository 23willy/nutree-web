import {useEffect, useEffectEvent} from "react";
import { useRouter } from "next/navigation";
import { OAuthProvider } from "appwrite";
import { account } from "@/features/auth/appwrite";
import { useAuthStore, type AuthUser } from "@/features/auth/stores/AuthStore";
import {PROTECTED_ROUTES, ONBOARDING_ROUTES, nextPath} from "@/features/auth/auth.constants";
import { useBoardStore } from "@/features/board/stores/BoardStore";
import { useRoutePathname } from "@/features/settings/hooks/useTranslation";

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
        // aborted on unmount/cfcache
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
    const pathname = useRoutePathname();

    const register = async (email: string, password: string): Promise<void> => {
        const response = await fetch("/api/auth/register", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
        });
        if (!response.ok) {
            const { error } = await response.json();
            throw new Error(error ?? "auth.unknown");
        }
        const user: AuthUser = await response.json();
        setCurrent(user);
        router.push(nextPath("/onboarding"));
    };

    const loginWithPassword = async (email: string, password: string): Promise<void> => {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
        });
        if (!response.ok) {
            const { error } = await response.json();
            throw new Error(error ?? "auth.unknown");
        }
        const user: AuthUser = await response.json();
        setCurrent(user);
        router.push(nextPath("/dashboard"));
    };

    const loginWithGoogle = async (): Promise<void> => {
        const success = new URL("/api/auth/oauth/callback", window.location.origin);
        success.searchParams.set("next", nextPath("/dashboard"));

        account.createOAuth2Token({
            provider: OAuthProvider.Google,
            success: success.toString(),
            failure: window.location.origin + "/login",
        });
    };

    const logout = async (): Promise<void> => {
        await fetch("/api/auth/logout", { method: "POST" });
        useBoardStore.getState().reset();
        setCurrent(null);
        router.push("/login");
    };

    const redirectIfSignedOut = useEffectEvent((authenticated: boolean) => {
        if (authenticated) {
            return;
        }
        if (!requiresAuth(pathname)) {
            return;
        }
        router.push("/login");
    })

    // checks session on mount, a session ending on mid-visit is  caught on next navigation
    useEffect(() => {
        const controller = new AbortController();
        getCurrentUser(controller.signal).then((authenticated) => {
            if (controller.signal.aborted) {
                return;
            }
            redirectIfSignedOut(authenticated);
        });
        return () => controller.abort();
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