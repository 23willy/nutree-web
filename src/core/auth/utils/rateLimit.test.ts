import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { rateLimit, resetRateLimits } from "./rateLimit";

// Mirrors the recovery route's settings: 3 requests per 15 minutes.
const LIMIT = 3;
const WINDOW = 15 * 60 * 1000;

// The limiter keeps module-level state and reads Date.now(), so each test
// starts from a clean map and a controllable clock.
beforeEach(() => {
    resetRateLimits();
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
});

// ─── within the limit ──────────────────────────────────────────────────────

describe("rateLimit — within the limit", () => {
    it("allows the first request", () => {
        expect(rateLimit("key", LIMIT, WINDOW).limited).toBe(false);
    });

    it("allows every request up to the limit", () => {
        for (let i = 0; i < LIMIT; i++) {
            expect(rateLimit("key", LIMIT, WINDOW).limited).toBe(false);
        }
    });

    it("counts remaining down to zero", () => {
        expect(rateLimit("key", LIMIT, WINDOW).remaining).toBe(2);
        expect(rateLimit("key", LIMIT, WINDOW).remaining).toBe(1);
        expect(rateLimit("key", LIMIT, WINDOW).remaining).toBe(0);
    });
});

// ─── over the limit ────────────────────────────────────────────────────────

describe("rateLimit — over the limit", () => {
    it("blocks the request after the limit is reached", () => {
        for (let i = 0; i < LIMIT; i++) rateLimit("key", LIMIT, WINDOW);
        expect(rateLimit("key", LIMIT, WINDOW).limited).toBe(true);
    });

    it("reports a retryAfter that falls inside the window", () => {
        for (let i = 0; i < LIMIT; i++) rateLimit("key", LIMIT, WINDOW);
        const blocked = rateLimit("key", LIMIT, WINDOW);

        expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
        expect(blocked.retryAfterSeconds).toBeLessThanOrEqual(WINDOW / 1000);
    });

    it("does not extend the lockout when a blocked caller keeps trying", () => {
        for (let i = 0; i < LIMIT; i++) rateLimit("key", LIMIT, WINDOW);

        vi.advanceTimersByTime(WINDOW / 2);
        expect(rateLimit("key", LIMIT, WINDOW).limited).toBe(true);

        vi.advanceTimersByTime(WINDOW / 2 + 1000);
        expect(rateLimit("key", LIMIT, WINDOW).limited).toBe(false);
    });
});

// ─── key isolation ─────────────────────────────────────────────────────────

describe("rateLimit — key isolation", () => {
    it("tracks each key independently", () => {
        for (let i = 0; i < LIMIT; i++) rateLimit("ip:1.1.1.1", LIMIT, WINDOW);

        expect(rateLimit("ip:1.1.1.1", LIMIT, WINDOW).limited).toBe(true);
        expect(rateLimit("ip:2.2.2.2", LIMIT, WINDOW).limited).toBe(false);
    });
});

// ─── window expiry ─────────────────────────────────────────────────────────

describe("rateLimit — window expiry", () => {
    it("still blocks just before the window has passed", () => {
        for (let i = 0; i < LIMIT; i++) rateLimit("key", LIMIT, WINDOW);

        vi.advanceTimersByTime(WINDOW - 1000);
        expect(rateLimit("key", LIMIT, WINDOW).limited).toBe(true);
    });

    it("allows again once the window has passed", () => {
        for (let i = 0; i < LIMIT; i++) rateLimit("key", LIMIT, WINDOW);
        expect(rateLimit("key", LIMIT, WINDOW).limited).toBe(true);

        vi.advanceTimersByTime(WINDOW + 1000);
        expect(rateLimit("key", LIMIT, WINDOW).limited).toBe(false);
    });
});