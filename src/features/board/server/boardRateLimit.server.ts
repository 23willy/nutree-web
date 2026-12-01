import { NextResponse } from "next/server";

import { rateLimit } from "@/features/auth/utils/rateLimit";

// 429 guard for board routes - returns the response to send, or null when the call may proceed
export function boardRateLimit(key: string, limit: number, windowMs: number): NextResponse | null {
    const result = rateLimit(key, limit, windowMs);

    if (!result.limited) {
        return null;
    }

    return NextResponse.json(
        { error: "board.rateLimit" },
        {
            status: 429,
            headers: { "Retry-After": String(result.retryAfterSeconds) }
        }
    );
}
