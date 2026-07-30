import { z } from "zod";

import { NextRequest, NextResponse } from "next/server";

import { AppwriteException } from "node-appwrite";
import { appwriteErrorKey, createPublicAccount } from "@/core/auth/appwrite.server";

import { rateLimit } from "@/core/auth/utils/rateLimit";
import { getClientIp } from "@/core/auth/utils/getClientIp";

// recovery - schemata
const requestRecoverySchema = z.object({
    email: z.string().email().max(50)
});

const confirmRecoverySchema = z.object({
    userId: z.string().min(1),
    secret: z.string().min(1),
    password: z.string().min(8).max(50)
});

// rate limiting - constants
const RECOVERY_LIMIT = 3;
const RECOVERY_WINDOW_MS = 15 * 60 * 1000;

const RECOVERY_CONFIRM_LIMIT = 10;
const RECOVERY_CONFIRM_WINDOW_MS = 15 * 60 * 1000;

// have appwrite send email with a link to reset password
export async function POST(request: NextRequest) {
    const body = await request.json();
    const parsed = requestRecoverySchema.safeParse(body);

    if (!parsed.success) {
        return NextResponse.json({error: "auth.invalid_email"}, {status: 400});
    }

    const ip = getClientIp(request);
    const email = parsed.data.email.trim().toLowerCase();

    const byIp = rateLimit(`recovery:ip:${ip}`, RECOVERY_LIMIT, RECOVERY_WINDOW_MS);
    const byEmail = rateLimit(`recovery:email:${email}`, RECOVERY_LIMIT, RECOVERY_WINDOW_MS);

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
        await createPublicAccount().createRecovery({
            email,
            url: new URL("/reset-password", request.nextUrl.origin).toString()
        });

        return NextResponse.json({ok: true});

    } catch (error) {
        if (error instanceof AppwriteException) {
            if (error.type === "user_not_found") {
                return NextResponse.json({ok: true});
            }

            if (error.type === "general_rate_limit_exceeded") {
                return NextResponse.json({error: appwriteErrorKey(error)}, {status: error.code ?? 429});
            }

            console.error("[auth/recovery]", error.type, error.message);

        } else {
            console.error("[auth/recovery]", error);
        }

        return NextResponse.json({error: "auth.unknown"}, {status: 500});
    }
}

export async function PUT(request: NextRequest) {
    const body = await request.json();
    const parsed = confirmRecoverySchema.safeParse(body);

    if (!parsed.success) {
        return NextResponse.json({error: "auth.invalid_input"}, {status: 400})
    }

    const ip = getClientIp(request);
    const byIp = rateLimit(`recovery:confirm:ip:${ip}`, RECOVERY_CONFIRM_LIMIT, RECOVERY_CONFIRM_WINDOW_MS);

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
        await createPublicAccount().updateRecovery({
            userId: parsed.data.userId,
            secret: parsed.data.secret,
            password: parsed.data.password
        });

        return NextResponse.json({ok: true});

    } catch (error) {
        if (error instanceof AppwriteException) {
            return NextResponse.json({error: appwriteErrorKey(error)}, {status: error.code ?? 401});
        }
        console.error("[auth/recovery:confirm]", error);
        return NextResponse.json({error: "auth.unknown"}, {status: 500});
    }
}