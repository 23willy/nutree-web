import { NextRequest, NextResponse } from "next/server";

import { AppwriteException } from "node-appwrite";

import {
    createPublicAccount,
    createSessionAccount,
    appwriteErrorKey,
    AUTH_COOKIE,
    AUTH_COOKIE_OPTIONS,
} from "@/features/auth/appwrite.server";

import { loginSchema } from "@/features/auth/auth.schemas";
import { LEGAL_COOKIE } from "@/features/auth/auth.constants";
import { toSessionUser } from "@/features/auth/session.server";
import { getClientIp } from "@/features/auth/utils/getClientIp";
import { rateLimit, clearRateLimit } from "@/features/auth/utils/rateLimit";

// rate limiting - constants
const LOGIN_IP_LIMIT = 10;
const LOGIN_EMAIL_LIMIT = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

// login - with email and password
export async function POST(request: NextRequest) {
    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);

    if (!parsed.success) {
        return NextResponse.json({ error: "auth.invalid_credentials" }, { status: 400 });
    }

    const { email, password } = parsed.data;

    const ip = getClientIp(request);
    const ipKey = `login:ip:${ip}`;
    const byIp = rateLimit(ipKey, LOGIN_IP_LIMIT, LOGIN_WINDOW_MS);

    const normalizedEmail = email.trim().toLowerCase();
    const emailKey = `login:email:${normalizedEmail}`;
    const byEmail = rateLimit(emailKey, LOGIN_EMAIL_LIMIT, LOGIN_WINDOW_MS);

    // rate limiting
    if (byIp.limited || byEmail.limited) {
        return NextResponse.json(
            {
                error: "auth.rate_limit"
            },
            {
                status: 429,
                headers: {
                    "Retry-After": String(Math.max(byIp.retryAfterSeconds, byEmail.retryAfterSeconds))
                }
            }
        )
    }

    try {
        const session = await createPublicAccount().createEmailPasswordSession(email, password);
        const user = await createSessionAccount(session.secret).get();

        clearRateLimit(ipKey);
        clearRateLimit(emailKey);

        const response = NextResponse.json(toSessionUser(user));
        response.cookies.set(AUTH_COOKIE, session.secret, AUTH_COOKIE_OPTIONS);

        response.cookies.delete(LEGAL_COOKIE);

        return response;

    } catch (error) {
        if (error instanceof AppwriteException) {
            console.error("[auth/login]", error.type, error.message);
            return NextResponse.json({ error: appwriteErrorKey(error) }, { status: error.code ?? 401 });
        }
        console.error("[auth/login]", error);
        return NextResponse.json({ error: "auth.unknown" }, { status: 500 });
    }
}