import { cookies } from "next/headers";
import { AUTH_COOKIE } from "@/core/auth/auth.constants";
import { createSessionAccount } from "@/core/auth/appwrite.server";
import { AppwriteException } from "node-appwrite";

export interface SessionUser {
    $id: string;
    name: string;
    email: string;
}

export async function getSessionUser(): Promise<SessionUser | null> {
    const secret = (await (cookies())).get(AUTH_COOKIE)?.value;

    if (!secret) {
        return null;
    }

    try {
        const user = await createSessionAccount(secret).get();

        return {
            $id: user.$id,
            name: user.name,
            email: user.email
        }

    } catch (error) {
        if (error instanceof AppwriteException) {
            return null;
        }

        console.error("[getSessionUser] Error fetching user:", error);
        return null;
    }
}