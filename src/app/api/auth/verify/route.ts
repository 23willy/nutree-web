import { NextRequest, NextResponse } from "next/server";

import { createGuestAccount, createServerUsers } from "@/features/auth/appwrite.server";
import { serverEnv } from "@/features/auth/env.server";
import { getClientIp } from "@/features/auth/utils/getClientIp";
import { rateLimit } from "@/features/auth/utils/rateLimit";

// rate limiting - constants
const VERIFY_LIMIT = 10;
const VERIFY_WINDOW_MS = 15 * 60 * 1000;

async function verify(userId: string | null, secret: string | null): Promise<boolean> {
    if (!userId || !secret) {
        return false;
    }

    try {
        await createGuestAccount().updateVerification({ userId, secret });
        return true;
    } catch {
        const user = await createServerUsers().get({ userId }).catch(() => null);
        return user?.emailVerification ?? false;
    }
}

function toDashboard(verified: boolean): NextResponse {
    const url = new URL("/dashboard", serverEnv.APP_URL);
    url.searchParams.set("emailVerified", verified ? "1" : "0");
    return NextResponse.redirect(url);
}

// confirms the link from the verification mail, then back to the dashboard with the result
export async function GET(request: NextRequest) {
    const ip = getClientIp(request);
    const byIp = rateLimit("verify:ip:" + ip, VERIFY_LIMIT, VERIFY_WINDOW_MS);

    if (byIp.limited) {
        return toDashboard(false);
    }

    const userId = request.nextUrl.searchParams.get("userId");
    const secret = request.nextUrl.searchParams.get("secret");

    return toDashboard(await verify(userId, secret));
}
