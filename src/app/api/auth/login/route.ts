import { NextRequest, NextResponse } from "next/server";
import { AppwriteException } from "node-appwrite";
import { z } from "zod";
import {
    createPublicAccount,
    createSessionAccount,
    appwriteErrorKey,
    AUTH_COOKIE,
    AUTH_COOKIE_OPTIONS,
} from "@/core/auth/appwrite.server";

const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1).max(256),
});

export async function POST(request: NextRequest) {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json({ error: "Invalid email or password." }, { status: 400 });
    }
    const { email, password } = parsed.data;

    try {
        const session = await createPublicAccount().createEmailPasswordSession(email, password);
        const user = await createSessionAccount(session.secret).get();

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
        return NextResponse.json({ error: "Login failed" }, { status: 500 });
    }
}