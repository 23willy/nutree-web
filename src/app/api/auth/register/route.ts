import { NextRequest, NextResponse } from "next/server";
import { AppwriteException, ID } from "node-appwrite";
import {
    createPublicAccount,
    createSessionAccount,
    AUTH_COOKIE,
    AUTH_COOKIE_OPTIONS,
} from "@/lib/appwrite.server";

export async function POST(request: NextRequest) {
    const { email, password } = await request.json();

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
            return NextResponse.json({ error: error.message }, { status: error.code ?? 400 });
        }
        console.error("[auth/register]", error);
        return NextResponse.json({ error: "Registration failed" }, { status: 500 });
    }
}