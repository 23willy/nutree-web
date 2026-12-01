import { NextRequest, NextResponse } from "next/server";
import { createSessionAccount, AUTH_COOKIE } from "@/features/auth/appwrite.server";
import { toSessionUser } from "@/features/auth/session.server";

// returns the signed-in user for client hydration; on a rejected secret it 401s and drops the cookie so the client stops resending
export async function GET(request: NextRequest) {
    const secret = request.cookies.get(AUTH_COOKIE)?.value;

    if (!secret) {
        return NextResponse.json(null, { status: 401 });
    }

    try {
        const user = await createSessionAccount(secret).get();
        return NextResponse.json(toSessionUser(user));
    } catch (error) {
        console.warn("[auth/me] Session validation failed:", error);
        const response = NextResponse.json(null, { status: 401 });
        response.cookies.delete(AUTH_COOKIE);
        return response;
    }
}