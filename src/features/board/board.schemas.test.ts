import { describe, it, expect } from "vitest";
import { boardIdSchema, createBoardSchema, updateBoardSchema, inviteSchema } from "./board.schemas";

// ─── boardIdSchema ─────────────────────────────────────────────────────────

describe("boardIdSchema", () => {
    it("accepts an appwrite generated id", () => {
        expect(boardIdSchema.safeParse("6aa0338800367d079715").success).toBe(true);
    });

    it("accepts a 36 character id", () => {
        expect(boardIdSchema.safeParse("a".repeat(36)).success).toBe(true);
    });

    it("rejects a 37 character id", () => {
        expect(boardIdSchema.safeParse("a".repeat(37)).success).toBe(false);
    });

    it("rejects a leading hyphen or underscore", () => {
        expect(boardIdSchema.safeParse("-board").success).toBe(false);
        expect(boardIdSchema.safeParse("_board").success).toBe(false);
    });

    it("rejects characters that would break a document id", () => {
        expect(boardIdSchema.safeParse("nutree:board").success).toBe(false);
        expect(boardIdSchema.safeParse("my board").success).toBe(false);
        expect(boardIdSchema.safeParse("board.id").success).toBe(false);
    });

    it("rejects an empty string", () => {
        expect(boardIdSchema.safeParse("").success).toBe(false);
    });
});

// ─── createBoardSchema ─────────────────────────────────────────────────────

describe("createBoardSchema", () => {
    it("trims the title", () => {
        const result = createBoardSchema.safeParse({ title: "  Weekly Planning  " });
        expect(result.success && result.data.title).toBe("Weekly Planning");
    });

    it("accepts a 100 character title", () => {
        expect(createBoardSchema.safeParse({ title: "a".repeat(100) }).success).toBe(true);
    });

    it("rejects a title over 100 characters", () => {
        expect(createBoardSchema.safeParse({ title: "a".repeat(101) }).success).toBe(false);
    });

    it("rejects an empty or whitespace-only title", () => {
        expect(createBoardSchema.safeParse({ title: "" }).success).toBe(false);
        expect(createBoardSchema.safeParse({ title: "   " }).success).toBe(false);
    });

    it("rejects a missing title", () => {
        expect(createBoardSchema.safeParse({}).success).toBe(false);
    });
});

// ─── updateBoardSchema ─────────────────────────────────────────────────────

describe("updateBoardSchema", () => {
    it("accepts a rename on its own", () => {
        expect(updateBoardSchema.safeParse({ title: "Renamed" }).success).toBe(true);
    });

    it("accepts a stats write on its own", () => {
        expect(updateBoardSchema.safeParse({ wordCount: 12, characterCount: 80 }).success).toBe(true);
    });

    it("accepts zero counts", () => {
        expect(updateBoardSchema.safeParse({ wordCount: 0, characterCount: 0 }).success).toBe(true);
    });

    it("accepts an empty description", () => {
        expect(updateBoardSchema.safeParse({ description: "" }).success).toBe(true);
    });

    it("rejects an empty body", () => {
        expect(updateBoardSchema.safeParse({}).success).toBe(false);
    });

    it("rejects negative or fractional counts", () => {
        expect(updateBoardSchema.safeParse({ wordCount: -1 }).success).toBe(false);
        expect(updateBoardSchema.safeParse({ characterCount: 1.5 }).success).toBe(false);
    });

    it("rejects counts above the cap", () => {
        expect(updateBoardSchema.safeParse({ wordCount: 10_000_001 }).success).toBe(false);
    });

    it("rejects a description over 500 characters", () => {
        expect(updateBoardSchema.safeParse({ description: "a".repeat(501) }).success).toBe(false);
    });
});

// ─── inviteSchema ──────────────────────────────────────────────────────────

describe("inviteSchema", () => {
    it("lowercases and trims the email", () => {
        const result = inviteSchema.safeParse({ email: "  Willem@Example.COM ", role: "editor" });
        expect(result.success && result.data.email).toBe("willem@example.com");
    });

    it("accepts both assignable roles", () => {
        expect(inviteSchema.safeParse({ email: "a@b.com", role: "editor" }).success).toBe(true);
        expect(inviteSchema.safeParse({ email: "a@b.com", role: "viewer" }).success).toBe(true);
    });

    it("rejects owner as an assignable role", () => {
        expect(inviteSchema.safeParse({ email: "a@b.com", role: "owner" }).success).toBe(false);
    });

    it("rejects an invalid email", () => {
        expect(inviteSchema.safeParse({ email: "not-an-email", role: "viewer" }).success).toBe(false);
    });

    it("rejects a missing role", () => {
        expect(inviteSchema.safeParse({ email: "a@b.com" }).success).toBe(false);
    });
});
