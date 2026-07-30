export interface RateLimitResult {
    limited: boolean;
    remaining: number;
    retryAfterSeconds: number;
}

interface Entry {
    timestamps: number[];
    windowMs: number;
}
const entries = new Map<string, Entry>();

const SWEEP_INTERVAL_MS = 5 * 60 * 1000;
let lastSweep = Date.now();

// drop keys that ...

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

export function clearRateLimit(key: string): void {
    entries.delete(key);
}

// for tests
export function resetRateLimits(): void {
    entries.clear();
}
