import { NextRequest, NextResponse } from "next/server";
import { AppwriteException, ID } from "node-appwrite";
import { z } from "zod";
import {
    createPublicAccount,
    createSessionAccount,
    appwriteErrorKey,
    AUTH_COOKIE,
    AUTH_COOKIE_OPTIONS,
} from "@/core/auth/appwrite.server";

const registerSchema = z.object({
    email: z.string().email(),
    password: z.string().min(8).max(256),
});

export async function POST(request: NextRequest) {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
        return NextResponse.json({ error: "Invalid email or password." }, { status: 400 });
    }
    const { email, password } = parsed.data;

    try {
        const account = createPublicAccount();
        await account.create(ID.unique(), email, password);

        const session = await account.createEmailPasswordSession(email, password);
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
            console.error("[auth/register]", error.type, error.message);
            return NextResponse.json({ error: appwriteErrorKey(error) }, { status: error.code ?? 400 });
        }
        console.error("[auth/register]", error);
        return NextResponse.json({ error: "Registration failed" }, { status: 500 });
    }
}