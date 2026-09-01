import { NextRequest, NextResponse } from "next/server";

import { z } from "zod";

import { AppwriteException } from "node-appwrite";

import {
    createPublicAccount,
    createSessionAccount,
    appwriteErrorKey,
    AUTH_COOKIE,
    AUTH_COOKIE_OPTIONS,
} from "@/core/auth/appwrite.server";

import { getClientIp } from "@/core/auth/utils/getClientIp";
import { rateLimit, clearRateLimit } from "@/core/auth/utils/rateLimit";

// login - schema
const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1).max(256),
});

// rate limiting - constants
const LOGIN_IP_LIMIT = 10;
const LOGIN_EMAIL_LIMIT = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

// login - with email and password
export async function POST(request: NextRequest) {
    const body = await request.json();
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

        const response = NextResponse.json({
            $id: user.$id,
            name: user.name,
            email: user.email,
        });
        response.cookies.set(AUTH_COOKIE, session.secret, AUTH_COOKIE_OPTIONS);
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