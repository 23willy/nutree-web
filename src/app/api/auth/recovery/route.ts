import { z } from "zod";
import { NextRequest, NextResponse } from "next/server";
import {AppwriteException} from "node-appwrite";
import {appwriteErrorKey, createPublicAccount} from "@/core/auth/appwrite.server";

const requestRecoverySchema = z.object({
    email: z.string().email().max(50)
});
const confirmRecoverySchema = z.object({
    userId: z.string().min(1),
    secret: z.string().min(1),
    password: z.string().min(8).max(50)
});

// have appwrite send email with a link to reset password
export async function POST(request: NextRequest) {
    const body = await request.json();
    const parsed = requestRecoverySchema.safeParse(body);

    if (!parsed.success) {
        return NextResponse.json({error: "auth.invalid_email"}, {status: 400});
    }

    try {
        await createPublicAccount().createRecovery({
            email: parsed.data.email,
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