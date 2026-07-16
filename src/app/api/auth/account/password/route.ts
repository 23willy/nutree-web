import { NextRequest, NextResponse } from "next/server";
import { AppwriteException } from "node-appwrite";
import { z } from "zod";
import {
    createSessionAccount,
    appwriteErrorKey,
    AUTH_COOKIE,
} from "@/core/auth/appwrite.server";

const changePasswordSchema = z.object({
    currentPassword: z.string().min(1).max(256),
    newPassword: z.string().min(8).max(256),
});

export async function PATCH(request: NextRequest) {
    const secret = request.cookies.get(AUTH_COOKIE)?.value;
    if (!secret) {
        return NextResponse.json({ error: "auth.unknown" }, { status: 401 });
    }

    const body = await request.json();
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json({ error: "auth.invalid_input" }, { status: 400 });
    }

    try {
        await createSessionAccount(secret).updatePassword({
            password: parsed.data.newPassword,
            oldPassword: parsed.data.currentPassword,
        })

        return NextResponse.json({ ok: true });

    } catch (error) {
        if (error instanceof AppwriteException) {
            console.error("[auth/account/password]", error.type, error.message);
            const key = error.type === "user_invalid_credentials"
                ? "auth.wrong_password"
                : appwriteErrorKey(error);
            return NextResponse.json({ error: key }, { status: error.code ?? 401 });
        }
        console.error("[auth/account/password]", error);
        return NextResponse.json({ error: "auth.unknown" }, { status: 500 });
    }
}