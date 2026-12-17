import { cookies } from "next/headers";
import { AUTH_COOKIE } from "@/features/auth/auth.constants";
import { createSessionAccount } from "@/features/auth/appwrite.server";
import { normalizeDisplayName } from "@/features/auth/utils/normalizeDisplayName";
import { AppwriteException, Models } from "node-appwrite";

export interface SessionUser {
    $id: string;
    name: string;
    email: string;
    emailVerification: boolean;
}

// the single shape an appwrite account leaves the server in; normalizes here because a name set outside
// our own form - an oauth provider, or an account predating the schema - never passed changeNameSchema.
export function toSessionUser(user: Models.User<Models.Preferences>): SessionUser {
    return {
        $id: user.$id,
        name: normalizeDisplayName(user.name),
        email: user.email,
        emailVerification: user.emailVerification
    }
}

export async function getSessionUser(): Promise<SessionUser | null> {
    const secret = (await (cookies())).get(AUTH_COOKIE)?.value;

    if (!secret) {
        return null;
    }

    try {
        const user = await createSessionAccount(secret).get();

        return toSessionUser(user);

    } catch (error) {
        if (error instanceof AppwriteException) {
            return null;
        }

        console.error("[getSessionUser] Error fetching user:", error);
        return null;
    }
}