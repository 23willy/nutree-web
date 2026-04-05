import { Client, Account } from "node-appwrite";
import { env } from "@/lib/env";
import { serverEnv } from "@/lib/env.server";
import { AUTH_COOKIE, AUTH_COOKIE_MAX_AGE } from "@/lib/auth.constants";

export { AUTH_COOKIE, AUTH_COOKIE_MAX_AGE };

export const AUTH_COOKIE_OPTIONS = {
    httpOnly: true,
    secure: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: AUTH_COOKIE_MAX_AGE,
} as const;

function base(): Client {
    return new Client()
        .setEndpoint(env.NEXT_PUBLIC_APPWRITE_ENDPOINT)
        .setProject(env.NEXT_PUBLIC_APPWRITE_PROJECT_ID);
}

/** API-key authenticated — for login, register, OAuth token exchange. */
export function createPublicAccount(): Account {
    return new Account(base().setKey(serverEnv.APPWRITE_API_KEY));
}

/** Scoped to a specific user session — for me, logout, etc. */
export function createSessionAccount(secret: string): Account {
    return new Account(base().setSession(secret));
}