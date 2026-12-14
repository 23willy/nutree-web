import { NextRequest, NextResponse } from "next/server";
import { Models } from "node-appwrite";
import {
    createPublicAccount,
    createSessionAccount,
    AUTH_COOKIE,
    AUTH_COOKIE_OPTIONS,
} from "@/features/auth/appwrite.server";
import {safeNext, LEGAL_COOKIE, LEGAL_VERSION} from "@/features/auth/auth.constants";
import { serverEnv } from "@/features/auth/env.server";

// appwrite creates a google account just before this callback runs
function isNewAccount(user: Models.User<Models.Preferences>): boolean {
    return Date.now() - Date.parse(user.registration) < 5 * 60 * 1000;
}

// Appwrite redirects here after createOAuth2Token completes, with ?userId=...&secret=...
export async function GET(request: NextRequest) {
    const { searchParams } = request.nextUrl;
    const userId = searchParams.get("userId");
    const secret = searchParams.get("secret");

    if (!userId || !secret) {
        return NextResponse.redirect(new URL("/login", serverEnv.APP_URL));
    }

    try {
        const session = await createPublicAccount().createSession(userId, secret);
        const user = await createSessionAccount(session.secret).get(); // verify session is valid

        const next = safeNext(searchParams.get("next")) ?? "/dashboard";
        const response = NextResponse.redirect(new URL(next, serverEnv.APP_URL));
        response.cookies.set(AUTH_COOKIE, session.secret, AUTH_COOKIE_OPTIONS);

        if (isNewAccount(user)) {
            try {
                await createSessionAccount(session.secret).updatePrefs({ legalVersion: LEGAL_VERSION, legalAcceptedAt: new Date().toISOString() });
            } catch (error) {
                console.warn("[oauth/callback] Failed to save legal acceptance:", error);
            }
        }
        response.cookies.delete(LEGAL_COOKIE);

        return response;
    } catch (error) {
        console.error("[oauth/callback] Failed to create session:", error);
        return NextResponse.redirect(new URL("/login", serverEnv.APP_URL));
    }
}