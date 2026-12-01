import {AuthUser, useAuthStore} from "@/features/auth/stores/AuthStore";

export function useAccount() {
    const { setCurrent } = useAuthStore.getState();

    const updateName = async (name: string): Promise<void> => {
        const response = await fetch("/api/auth/account/name", {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ name }),
        })

        if (!response.ok) {
            const { error } = await response.json();
            throw new Error(error ?? "auth.unknown");
        }

        const user: AuthUser = await response.json();
        setCurrent(user);
    }

    const updatePassword = async (currentPassword: string, newPassword: string): Promise<void> => {
        const response = await fetch("/api/auth/account/password", {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ currentPassword, newPassword }),
        })
        if (!response.ok) {
            const { error } = await response.json();
            throw new Error(error ?? "auth.unknown");
        }
    }

    const requestRecovery = async (email: string): Promise<void> => {
        const response = await fetch("/api/auth/recovery", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ email }),
        })
        if (!response.ok) {
            const { error } = await response.json();
            throw new Error(error ?? "auth.unknown");
        }
    }

    const confirmRecovery = async (userId: string, secret: string, password: string): Promise<void> => {
        const response = await fetch("/api/auth/recovery", {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ userId, secret, password }),
        })
        if (!response.ok) {
            const { error } = await response.json();
            throw new Error(error ?? "auth.unknown");
        }
    }
    return {
        updateName,
        updatePassword,
        requestRecovery,
        confirmRecovery,
    }
}