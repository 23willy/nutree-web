import { account } from "@/lib/appwrite";
import { ID, Models } from "appwrite";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";


export function useAuth() {

    const [current, setCurrent] = useState<Models.User<Models.Preferences> | null>(null);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    const register = async (email: string, password: string): Promise<void> => {
        await account.create({
            userId: ID.unique(),
            email,
            password
        });
        await login(email, password);
    }

    const login = async (email: string, password: string): Promise<void> => {
        const session = await account.createEmailPasswordSession({
            email,
            password
        });
        const user = await account.get();
        setCurrent(user);
        router.push("/");
    }

    const logout = async (): Promise<void> => {
        await account.deleteSession("current");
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
        login,
        logout,
    }
}