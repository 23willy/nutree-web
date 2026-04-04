import {account} from "@/lib/appwrite";
import {ID, OAuthProvider} from "appwrite";
import {useUserStore} from "@/user/stores/UserStore";
import {useAuthStore} from "@/core/auth/stores/AuthStore";
import {env} from "@/lib/env";

import {useEffect} from "react";
import {useRouter} from "next/navigation";


export function useAuth() {

    const current = useAuthStore((state) => state.current);
    const loading = useAuthStore((state) => state.loading);
    const { setCurrent, setLoading } = useAuthStore.getState();
    const router = useRouter();

    const register = async (email: string, password: string): Promise<void> => {
        await account.create({
            userId: ID.unique(),
            email,
            password
        });
        await loginWithPassword(email, password);
    }

    const loginWithPassword = async (email: string, password: string): Promise<void> => {
        try {
            const existingSession = await account.get();
            const currentSession = await account.getSession("current");


            document.cookie = `a_session_${env.NEXT_PUBLIC_APPWRITE_PROJECT_ID}=${currentSession.$id}; path=/; SameSite=Lax; max-age=2592000`;
            setCurrent(existingSession);
            router.push("/dashboard");
            return;
        } catch {
            // No existing session — fall through to create one
        }
        const session = await account.createEmailPasswordSession(email, password)
        document.cookie = `a_session_${env.NEXT_PUBLIC_APPWRITE_PROJECT_ID}=${session.secret}; path=/; SameSite=Lax; max-age=2592000`
        const user = await account.get()
        setCurrent(user)
        router.push("/dashboard")
    }

    const loginWithGoogle = async (): Promise<void> => {

        account.createOAuth2Session({
            provider: OAuthProvider.Google,
            success: "https://localhost:3000",
            failure: "https://localhost:3000"
        })

    }

    const logout = async (): Promise<void> => {
        await account.deleteSession("current");

        document.cookie = `a_session_${env.NEXT_PUBLIC_APPWRITE_PROJECT_ID}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
        document.cookie = `onboarding_complete=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT`;

        useUserStore.getState().resetProfile();
        setCurrent(null);
        router.push("/login");
    }

    const getCurrentUser = async () => {
        try {
            const user = await account.get();
            setCurrent(user);
        } catch (error) {
            setCurrent(null);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        getCurrentUser();
    }, []);

    return {
        current,
        loading,
        register,
        loginWithPassword,
        loginWithGoogle,
        logout
    }
}