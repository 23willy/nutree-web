import { NextRequest } from "next/server";

import { createHash } from "node:crypto";

// caller ip trusts cf-connecting-ip / x-forwarded-for since the app is deployed through a cloudflare-proxied cloudflared tunnel
export function getClientIp(request: NextRequest): string {
    return (
        request.headers.get("cf-connecting-ip")
        ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
        ?? request.headers.get("x-real-ip")
        ?? "unknown"
    )
}

// stable per-session limiter key - hashed so the raw session secret never lands in a map key
export function sessionKey(secret: string): string {
    return createHash("sha256").update(secret).digest("base64url").slice(0, 32);
}