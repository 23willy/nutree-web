export interface RateLimitResult {
    limited: boolean;
    remaining: number;
    retryAfterSeconds: number;
}

interface Entry {
    timestamps: number[];
    windowMs: number;
}

// NOTE: in-process only: limits are per instance and reset on deployment
// -> so for multi-instance deployment a different approach should be implemented!
const entries = new Map<string, Entry>();

const SWEEP_INTERVAL_MS = 5 * 60 * 1000;
let lastSweep = Date.now();

// drop keys whose newest hit has already fallen out of their own window
function sweep(now: number): void {
    if ( now - lastSweep <SWEEP_INTERVAL_MS) {
        return;
    }

    lastSweep = now;

    for (const [key, entry] of entries) {
        const newest = entry.timestamps[entry.timestamps.length - 1];
        if (newest === undefined || newest <= now - entry.windowMs) {
            entries.delete(key);
        }
    }
}

// rate limiter - counts hit per key in the last windowMs, only per instance -> see comment above entries map
export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
    const now = Date.now();
    sweep(now);

    const cutoff = now - windowMs;
    const timestamps = (entries.get(key)?.timestamps ?? []).filter((t) => t > cutoff);

    if (timestamps.length >= limit) {
        const oldest = timestamps[0];

        entries.set(key, { timestamps, windowMs });

        return {
            limited: true,
            remaining: 0,
            retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowMs - now) / 1000))
        }
    }
    timestamps.push(now);
    entries.set(key, { timestamps, windowMs });

    return {
        limited: false,
        remaining: limit - timestamps.length,
        retryAfterSeconds: 0
    }
}

// call after a success so its cleared after success
export function clearRateLimit(key: string): void {
    entries.delete(key);
}

// for testing
export function resetRateLimits(): void {
    entries.clear();
}
