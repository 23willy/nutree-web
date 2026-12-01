import { NextRequest, NextResponse } from "next/server";
import {
    createPublicAccount,
    createSessionAccount,
    AUTH_COOKIE,
    AUTH_COOKIE_OPTIONS,
} from "@/features/auth/appwrite.server";
import {safeNext} from "@/features/auth/auth.constants";

// Appwrite redirects here after createOAuth2Token completes, with ?userId=...&secret=...
export async function GET(request: NextRequest) {
    const { searchParams } = request.nextUrl;
    const userId = searchParams.get("userId");
    const secret = searchParams.get("secret");

    if (!userId || !secret) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    try {
        const session = await createPublicAccount().createSession(userId, secret);
        await createSessionAccount(session.secret).get(); // verify session is valid

        const next = safeNext(searchParams.get("next")) ?? "/dashboard";
        const response = NextResponse.redirect(new URL(next, request.url));
        response.cookies.set(AUTH_COOKIE, session.secret, AUTH_COOKIE_OPTIONS);
        return response;
    } catch (error) {
        console.error("[oauth/callback] Failed to create session:", error);
        return NextResponse.redirect(new URL("/login", request.url));
    }
}