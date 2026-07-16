import { describe, it, expect } from "vitest";
import {
    loginSchema,
    registerSchema,
    changeNameSchema,
    changePasswordSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
} from "./auth.schemas";

// ─── loginSchema ───────────────────────────────────────────────────────────

describe("loginSchema", () => {
    it("accepts a valid email and password", () => {
        expect(loginSchema.safeParse({ email: "a@b.com", password: "secret" }).success).toBe(true);
    });

    it("rejects an invalid email", () => {
        expect(loginSchema.safeParse({ email: "not-an-email", password: "secret" }).success).toBe(false);
    });

    it("rejects an empty password", () => {
        expect(loginSchema.safeParse({ email: "a@b.com", password: "" }).success).toBe(false);
    });
});

// ─── registerSchema ────────────────────────────────────────────────────────

describe("registerSchema", () => {
    it("accepts an 8-character password", () => {
        expect(registerSchema.safeParse({ email: "a@b.com", password: "12345678" }).success).toBe(true);
    });

    it("rejects a password shorter than 8 characters", () => {
        expect(registerSchema.safeParse({ email: "a@b.com", password: "1234567" }).success).toBe(false);
    });
});

// ─── changeNameSchema ──────────────────────────────────────────────────────

describe("changeNameSchema", () => {
    it("trims surrounding whitespace", () => {
        const result = changeNameSchema.safeParse({ name: "  Willem  " });
        expect(result.success).toBe(true);
        if (result.success) expect(result.data.name).toBe("Willem");
    });

    it("rejects a whitespace-only name", () => {
        expect(changeNameSchema.safeParse({ name: "   " }).success).toBe(false);
    });

    it("rejects a name longer than 50 characters", () => {
        expect(changeNameSchema.safeParse({ name: "a".repeat(51) }).success).toBe(false);
    });
});

// ─── changePasswordSchema ──────────────────────────────────────────────────

describe("changePasswordSchema", () => {
    it("accepts a filled current password and a valid new password", () => {
        expect(changePasswordSchema.safeParse({ currentPassword: "old", newPassword: "12345678" }).success).toBe(true);
    });

    it("rejects an empty current password", () => {
        expect(changePasswordSchema.safeParse({ currentPassword: "", newPassword: "12345678" }).success).toBe(false);
    });

    it("rejects a new password shorter than 8 characters", () => {
        expect(changePasswordSchema.safeParse({ currentPassword: "old", newPassword: "1234567" }).success).toBe(false);
    });
});

// ─── forgotPasswordSchema ──────────────────────────────────────────────────

describe("forgotPasswordSchema", () => {
    it("accepts a valid email", () => {
        expect(forgotPasswordSchema.safeParse({ email: "a@b.com" }).success).toBe(true);
    });

    it("rejects an invalid email", () => {
        expect(forgotPasswordSchema.safeParse({ email: "nope" }).success).toBe(false);
    });
});

// ─── resetPasswordSchema ───────────────────────────────────────────────────

describe("resetPasswordSchema", () => {
    it("accepts matching valid passwords", () => {
        expect(resetPasswordSchema.safeParse({ password: "12345678", confirmPassword: "12345678" }).success).toBe(true);
    });

    it("rejects mismatched passwords on the confirmPassword path", () => {
        const result = resetPasswordSchema.safeParse({ password: "12345678", confirmPassword: "different" });
        expect(result.success).toBe(false);
        if (!result.success) expect(result.error.issues[0].path).toEqual(["confirmPassword"]);
    });

    it("rejects a password shorter than 8 characters", () => {
        expect(resetPasswordSchema.safeParse({ password: "1234567", confirmPassword: "1234567" }).success).toBe(false);
    });
});