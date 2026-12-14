import { NextRequest, NextResponse } from "next/server";
import { createSessionAccount, AUTH_COOKIE } from "@/features/auth/appwrite.server";
import { LEGAL_COOKIE } from "@/features/auth/auth.constants";

// logout - delete session
export async function POST(request: NextRequest) {
    const secret = request.cookies.get(AUTH_COOKIE)?.value;
    const response = NextResponse.json({ success: true });
    response.cookies.delete(AUTH_COOKIE);
    response.cookies.delete(LEGAL_COOKIE);

    if (secret) {
        try {
            await createSessionAccount(secret).deleteSession("current");
        } catch (error) {
            console.warn("[auth/logout] Failed to delete Appwrite session:", error);
        }
    }

    return response;
}