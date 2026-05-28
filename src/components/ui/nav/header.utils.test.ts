import { describe, it, expect } from "vitest";
import { getInitials, getStaggerDelay } from "./header.utils";

// ─── getInitials ─────────────────────────────────────────────────────────────

describe("getInitials", () => {
    describe("when a name is provided", () => {
        it("returns first + last initial for a full name", () => {
            expect(getInitials("Willem Kunze", "w@example.com")).toBe("WK");
        });

        it("returns only the first initial for a single word name", () => {
            expect(getInitials("Willem", "w@example.com")).toBe("W");
        });

        it("uses first and last word when name has more than two parts", () => {
            expect(getInitials("Mary Jane Watson", "m@example.com")).toBe("MW");
        });

        it("is case-insensitive — always returns uppercase", () => {
            expect(getInitials("alice bob", "a@example.com")).toBe("AB");
        });

        it("handles extra whitespace between words", () => {
            expect(getInitials("  John   Doe  ", "j@example.com")).toBe("JD");
        });

        it("ignores a name that is only whitespace and falls back to email", () => {
            expect(getInitials("   ", "fallback@example.com")).toBe("F");
        });
    });

    describe("when name is null or empty", () => {
        it("falls back to the first character of the email when name is null", () => {
            expect(getInitials(null, "user@example.com")).toBe("U");
        });

        it("falls back to email when name is an empty string", () => {
            expect(getInitials("", "z@example.com")).toBe("Z");
        });

        it("uppercases the email fallback initial", () => {
            expect(getInitials(null, "anna@example.com")).toBe("A");
        });
    });
});

// ─── getStaggerDelay ─────────────────────────────────────────────────────────

describe("getStaggerDelay", () => {
    const STAGGER = 0.15;

    describe("when nothing is hovered (activeIndex is null)", () => {
        it("returns 0 for every index", () => {
            expect(getStaggerDelay(0, null, STAGGER)).toBe(0);
            expect(getStaggerDelay(2, null, STAGGER)).toBe(0);
        });
    });

    describe("when the link itself is the active one", () => {
        it("returns 0 — the active link never animates", () => {
            expect(getStaggerDelay(1, 1, STAGGER)).toBe(0);
            expect(getStaggerDelay(3, 3, STAGGER)).toBe(0);
        });
    });

    describe("links to the left of the active one", () => {
        it("assigns sequence index equal to their own index (no skip needed)", () => {
            // activeIndex = 2 (Recipes): Chat(0), Map(1) are to the left
            expect(getStaggerDelay(0, 2, STAGGER)).toBe(0); // seq 0 → 0ms
            expect(getStaggerDelay(1, 2, STAGGER)).toBe(STAGGER); // seq 1 → 150ms
        });
    });

    describe("links to the right of the active one", () => {
        it("shifts sequence index by -1 to skip the active gap", () => {
            // activeIndex = 2 (Recipes): Board(3) is to the right, seq index = 3-1 = 2
            expect(getStaggerDelay(3, 2, STAGGER)).toBe(2 * STAGGER);
        });
    });

    describe("wave is seamless across a full 4-link nav", () => {
        it("produces a gapless left-to-right sequence when hovering the first link", () => {
            // activeIndex = 0 (Chat): Map, Recipes, Board get seq 0, 1, 2
            expect(getStaggerDelay(0, 0, STAGGER)).toBe(0);            // active
            expect(getStaggerDelay(1, 0, STAGGER)).toBe(0);  // seq 0
            expect(getStaggerDelay(2, 0, STAGGER)).toBe(STAGGER);  // seq 1
            expect(getStaggerDelay(3, 0, STAGGER)).toBe(2 * STAGGER);  // seq 2
        });

        it("produces a gapless sequence when hovering the last link", () => {
            // activeIndex = 3 (Board): Chat, Map, Recipes get seq 0, 1, 2
            expect(getStaggerDelay(0, 3, STAGGER)).toBe(0);
            expect(getStaggerDelay(1, 3, STAGGER)).toBe(STAGGER);
            expect(getStaggerDelay(2, 3, STAGGER)).toBe(2 * STAGGER);
            expect(getStaggerDelay(3, 3, STAGGER)).toBe(0);            // active
        });

        it("skips the middle link seamlessly when hovering index 1", () => {
            // activeIndex = 1 (Map): Chat(seq 0), Recipes(seq 1), Board(seq 2)
            expect(getStaggerDelay(0, 1, STAGGER)).toBe(0);
            expect(getStaggerDelay(1, 1, STAGGER)).toBe(0);            // active
            expect(getStaggerDelay(2, 1, STAGGER)).toBe(STAGGER);
            expect(getStaggerDelay(3, 1, STAGGER)).toBe(2 * STAGGER);
        });
    });
});
