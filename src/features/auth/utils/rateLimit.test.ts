import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {clearRateLimit, rateLimit, resetRateLimits} from "./rateLimit";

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

// ─── clearRateLimit ────────────────────────────────────────────────────────

describe("clearRateLimit", () => {
    it("lets a blocked key through again", () => {
        for (let i = 0; i < LIMIT; i++) rateLimit("key", LIMIT, WINDOW);
        expect(rateLimit("key", LIMIT, WINDOW).limited).toBe(true);

        clearRateLimit("key");
        expect(rateLimit("key", LIMIT, WINDOW).limited).toBe(false);
    });

    it("clears only the key it is given", () => {
        for (let i = 0; i < LIMIT; i++) {
            rateLimit("ip:1.1.1.1", LIMIT, WINDOW);
            rateLimit("ip:2.2.2.2", LIMIT, WINDOW);
        }

        clearRateLimit("ip:1.1.1.1");

        expect(rateLimit("ip:1.1.1.1", LIMIT, WINDOW).limited).toBe(false);
        expect(rateLimit("ip:2.2.2.2", LIMIT, WINDOW).limited).toBe(true);
    });

    it("is a no-op for a key that was never used", () => {
        expect(() => clearRateLimit("never-seen")).not.toThrow();
        expect(rateLimit("never-seen", LIMIT, WINDOW).remaining).toBe(LIMIT - 1);
    });
});

// ─── login settings ────────────────────────────────────────────────────────
// Mirrors the login route: 10 per IP, 5 per email, cleared on success.

const IP_LIMIT = 10;
const EMAIL_LIMIT = 5;

describe("rateLimit — login settings", () => {
    it("blocks the 6th attempt against one email", () => {
        for (let i = 0; i < EMAIL_LIMIT; i++) {
            expect(rateLimit("login:email:a@b.com", EMAIL_LIMIT, WINDOW).limited).toBe(false);
        }
        expect(rateLimit("login:email:a@b.com", EMAIL_LIMIT, WINDOW).limited).toBe(true);
    });

    it("does not punish a second account on the same IP", () => {
        for (let i = 0; i < EMAIL_LIMIT; i++) {
            rateLimit("login:ip:1.1.1.1", IP_LIMIT, WINDOW);
            rateLimit("login:email:a@b.com", EMAIL_LIMIT, WINDOW);
        }

        expect(rateLimit("login:email:a@b.com", EMAIL_LIMIT, WINDOW).limited).toBe(true);
        expect(rateLimit("login:email:b@b.com", EMAIL_LIMIT, WINDOW).limited).toBe(false);
        expect(rateLimit("login:ip:1.1.1.1", IP_LIMIT, WINDOW).limited).toBe(false);
    });

    it("still catches an attacker who rotates the email on one IP", () => {
        for (let i = 0; i < IP_LIMIT; i++) {
            expect(rateLimit("login:ip:1.1.1.1", IP_LIMIT, WINDOW).limited).toBe(false);
            rateLimit(`login:email:victim${i}@b.com`, EMAIL_LIMIT, WINDOW);
        }

        expect(rateLimit("login:ip:1.1.1.1", IP_LIMIT, WINDOW).limited).toBe(true);
    });

    it("gives a full budget back after a successful login", () => {
        const ipKey = "login:ip:1.1.1.1";
        const emailKey = "login:email:a@b.com";

        for (let i = 0; i < 4; i++) {
            rateLimit(ipKey, IP_LIMIT, WINDOW);
            rateLimit(emailKey, EMAIL_LIMIT, WINDOW);
        }

        // the route does this once the session and user fetch both succeed
        clearRateLimit(ipKey);
        clearRateLimit(emailKey);

        expect(rateLimit(emailKey, EMAIL_LIMIT, WINDOW).remaining).toBe(EMAIL_LIMIT - 1);
        expect(rateLimit(ipKey, IP_LIMIT, WINDOW).remaining).toBe(IP_LIMIT - 1);
    });
});

// ─── recovery: request vs confirm ──────────────────────────────────────────

describe("rateLimit — recovery request and confirm", () => {
    it("keeps separate budgets so a user can still use the link they asked for", () => {
        const RECOVERY_LIMIT = 3;
        const CONFIRM_LIMIT = 10;

        for (let i = 0; i < RECOVERY_LIMIT; i++) {
            rateLimit("recovery:ip:1.1.1.1", RECOVERY_LIMIT, WINDOW);
        }
        expect(rateLimit("recovery:ip:1.1.1.1", RECOVERY_LIMIT, WINDOW).limited).toBe(true);

        expect(rateLimit("recovery:confirm:ip:1.1.1.1", CONFIRM_LIMIT, WINDOW).limited).toBe(false);
    });
});

// ─── register settings ─────────────────────────────────────────────────────

describe("rateLimit — register settings", () => {
    it("blocks the 6th signup from one IP within the hour", () => {
        const REGISTER_LIMIT = 5;
        const HOUR = 60 * 60 * 1000;

        for (let i = 0; i < REGISTER_LIMIT; i++) {
            expect(rateLimit("register:ip:1.1.1.1", REGISTER_LIMIT, HOUR).limited).toBe(false);
        }
        expect(rateLimit("register:ip:1.1.1.1", REGISTER_LIMIT, HOUR).limited).toBe(true);
    });
});