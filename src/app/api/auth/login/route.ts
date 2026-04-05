import { NextRequest, NextResponse } from "next/server";
import { AppwriteException } from "node-appwrite";
import {
    createPublicAccount,
    createSessionAccount,
    AUTH_COOKIE,
    AUTH_COOKIE_OPTIONS,
} from "@/lib/appwrite.server";

export async function POST(request: NextRequest) {
    const { email, password } = await request.json();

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
            return NextResponse.json({ error: error.message }, { status: error.code ?? 401 });
        }
        console.error("[auth/login]", error);
        return NextResponse.json({ error: "Login failed" }, { status: 500 });
    }
}