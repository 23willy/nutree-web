import { NextRequest, NextResponse } from "next/server";

import { AppwriteException, ID } from "node-appwrite";

import {
    createPublicAccount,
    createSessionAccount,
    appwriteErrorKey,
    AUTH_COOKIE,
    AUTH_COOKIE_OPTIONS,
} from "@/features/auth/appwrite.server";

import { registerSchema } from "@/features/auth/auth.schemas";
import { toSessionUser } from "@/features/auth/session.server";
import { getClientIp } from "@/features/auth/utils/getClientIp";
import { rateLimit } from "@/features/auth/utils/rateLimit";
import { ONBOARDING_COOKIE, LEGAL_COOKIE, LEGAL_VERSION } from "@/features/auth/auth.constants";

// rate limiting - constants
const REGISTER_IP_LIMIT = 5;
const REGISTER_WINDOW_MS = 60 * 60 * 1000;

// register - with email and password + initiate session
export async function POST(request: NextRequest) {
    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
        return NextResponse.json({ error: "auth.invalid_input" }, { status: 400 });
    }
    const { email, password } = parsed.data;

    const ip = getClientIp(request);
    const byIp = rateLimit(`register:ip:${ip}`, REGISTER_IP_LIMIT, REGISTER_WINDOW_MS);

    if (byIp.limited) {
        return NextResponse.json(
            {
                error: "auth.rate_limit"
            },
            {
                status: 429,
                headers: {
                    "Retry-After": String(byIp.retryAfterSeconds)
                }
            }
        )
    }

    try {
        const account = createPublicAccount();
        await account.create(ID.unique(), email, password);

        const session = await account.createEmailPasswordSession(email, password);
        const sessionAccount = createSessionAccount(session.secret);
        const user = await sessionAccount.get();

        const response = NextResponse.json(toSessionUser(user));
        response.cookies.set(AUTH_COOKIE, session.secret, AUTH_COOKIE_OPTIONS);
        response.cookies.delete(ONBOARDING_COOKIE);

        try {
            await sessionAccount.updatePrefs({ legalVersion: LEGAL_VERSION, legalAcceptedAt: new Date().toISOString() });
            response.cookies.set(LEGAL_COOKIE, LEGAL_VERSION, AUTH_COOKIE_OPTIONS);
        } catch (error) {
            console.warn("[auth/register] Failed to save legal acceptance:", error);
        }

        return response;
    } catch (error) {
        if (error instanceof AppwriteException) {
            console.error("[auth/register]", error.type, error.message);
            return NextResponse.json({ error: appwriteErrorKey(error) }, { status: error.code ?? 400 });
        }
        console.error("[auth/register]", error);
        return NextResponse.json({ error: "auth.unknown" }, { status: 500 });
    }
}