import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE } from "@/core/auth/auth.constants";

import { appwriteErrorKey, createSessionAccount } from "@/core/auth/appwrite.server";
import { AppwriteException } from "node-appwrite";

import { sessionKey } from "@/core/auth/utils/getClientIp";
import { rateLimit } from "@/core/auth/utils/rateLimit";

const changeNameSchema = z.object({
    name: z.string().trim().min(1).max(50)
})

// rate limiting - constants
const NAME_LIMIT = 10;
const NAME_WINDOW_MS = 60 * 60 * 1000;

// partial update no post call
export async function PATCH(request: NextRequest) {
    const secret = request.cookies.get(AUTH_COOKIE)?.value;

    if (!secret) {
        return NextResponse.json({ error: "auth.unknown" }, { status: 401 });
    }

    const key = `account:name:${sessionKey(secret)}`;
    const byKey= rateLimit(key, NAME_LIMIT, NAME_WINDOW_MS);

    if (byKey.limited) {
        return NextResponse.json(
            { error: "auth.rate_limit" },
            { status: 429, headers: { "Retry-After": String(byKey.retryAfterSeconds)}}
        )
    }

    const body = await request.json();
    const parsed = changeNameSchema.safeParse(body);

    if (!parsed.success) {
        return NextResponse.json({ error: "auth.invalid_input" }, { status: 400 });
    }

    try {
        const user = await createSessionAccount(secret).updateName({name: parsed.data.name});
        return NextResponse.json({
            $id: user.$id,
            name: user.name,
            email: user.email
        })

    } catch (error) {
        if ( error instanceof AppwriteException ) {
            console.error("[auth/account/name]", error.type, error.message);
            return NextResponse.json({ error: appwriteErrorKey(error) }, { status: error.code ?? 401 });
        }
        console.error("[auth/account/name]", error);
        return NextResponse.json({ error: "auth.unknown" }, { status: 500 });
    }
}