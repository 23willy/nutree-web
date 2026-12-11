import { NextRequest, NextResponse } from "next/server";

import { contactSchema } from "@/features/contact/contact.schema";
import { contactMail } from "@/features/mail/contact/ContactMail";
import { sendMail } from "@/features/mail/mail.server";
import { serverEnv } from "@/features/auth/env.server";
import { getClientIp } from "@/features/auth/utils/getClientIp";
import { rateLimit, type RateLimitResult } from "@/features/auth/utils/rateLimit";

// rate limiting - constants
const IP_LIMIT = 3;
const IP_WINDOW_MS = 60 * 60 * 1000;

const TOTAL_LIMIT = 20;
const TOTAL_WINDOW_MS = 24 * 60 * 60 * 1000;

const MAX_BODY_BYTES = 16_000;

function limitedResponse(limit: RateLimitResult) {
    return NextResponse.json(
        { error: "auth.rate_limit" },
        { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
}

function unavailableResponse() {
    return NextResponse.json({ error: "contact.unavailable" }, { status: 502 });
}

// browsers send sec-fetch-site, older ones only origin
function isSameOrigin(request: NextRequest): boolean {
    const site = request.headers.get("sec-fetch-site");
    if (site) {
        return site === "same-origin";
    }

    return request.headers.get("origin") === new URL(serverEnv.APP_URL).origin;
}

function isJson(request: NextRequest): boolean {
    const type = request.headers.get("content-type");
    return type !== null && type.startsWith("application/json");
}

function isTooLarge(request: NextRequest): boolean {
    const length = request.headers.get("content-length");
    return length !== null && Number(length) > MAX_BODY_BYTES;
}

function parseJson(text: string): unknown {
    try {
        return JSON.parse(text);
    } catch {
        return null;
    }
}

function invalidResponse() {
    return NextResponse.json({ error: "auth.invalid_input" }, { status: 400 });
}

export async function POST(request: NextRequest) {
    if (!isSameOrigin(request) || !isJson(request) || isTooLarge(request)) {
        return invalidResponse();
    }

    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
        return invalidResponse();
    }

    const parsed = contactSchema.safeParse(parseJson(text));
    if (!parsed.success) {
        return invalidResponse();
    }

    if (parsed.data.website) {
        return NextResponse.json({ ok: true });
    }

    const byIp = rateLimit("contact:ip:" + getClientIp(request), IP_LIMIT, IP_WINDOW_MS);
    if (byIp.limited) {
        return limitedResponse(byIp);
    }

    const total = rateLimit("contact:total", TOTAL_LIMIT, TOTAL_WINDOW_MS);
    if (total.limited) {
        return limitedResponse(total);
    }

    const to = serverEnv.CONTACT_EMAIL;
    if (!to) {
        return unavailableResponse();
    }

    const sent = await sendMail(await contactMail({ to, from: parsed.data.email, message: parsed.data.message }));
    if (!sent) {
        return unavailableResponse();
    }

    return NextResponse.json({ ok: true });
}
