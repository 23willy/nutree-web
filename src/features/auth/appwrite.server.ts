import { Client, Account, AppwriteException, Storage, TablesDB, Users } from "node-appwrite";
import { env } from "@/features/auth/env";
import { serverEnv } from "@/features/auth/env.server";
import { AUTH_COOKIE, AUTH_COOKIE_MAX_AGE } from "@/features/auth/auth.constants";
import { BASE_LOCALE, LOCALE_META, type Locale } from "@/locales/registry";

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

export function createPublicAccount(): Account {
    return new Account(base().setKey(serverEnv.APPWRITE_AUTH_KEY));
}

export function createSessionAccount(secret: string, locale: Locale = BASE_LOCALE): Account {
    return new Account(base().setSession(secret).setLocale(LOCALE_META[locale].tag));
}

// account client without key or session, appwrite only confirms email links for guests
export function createGuestAccount(): Account {
    return new Account(base());
}

export function appwriteErrorKey(error: AppwriteException): string {
    switch (error.type) {
        case "user_invalid_token":          return "auth.recovery_invalid";
        case "user_invalid_credentials":    return "auth.invalid_credentials";
        case "user_already_exists":         return "auth.email_already_exists";
        case "user_email_already_exists":   return "auth.email_already_exists";
        case "user_invalid_email":          return "auth.invalid_email";
        case "password_recently_used":      return "auth.password_recently_used";
        case "general_argument_invalid":    return "auth.invalid_input";
        case "general_rate_limit_exceeded": return "auth.rate_limit";
        case "user_blocked":                return "auth.user_blocked";
        default:                            return "auth.unknown";
    }
}

export function createServerTablesDB(): TablesDB {
    return new TablesDB(base().setKey(serverEnv.APPWRITE_DATA_KEY));
}

export function createServerUsers(): Users {
    return new Users(base().setKey(serverEnv.APPWRITE_DATA_KEY));
}

export function createServerStorage(): Storage {
    return new Storage(base().setKey(serverEnv.APPWRITE_DATA_KEY));
}
