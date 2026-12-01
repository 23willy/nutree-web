import { describe, it, expect } from "vitest";
import {
    loginSchema,
    registerSchema,
    changeNameSchema,
    changePasswordSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
    confirmRecoverySchema,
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

    it("rejects a raw name past the pre-normalization cap", () => {
        expect(changeNameSchema.safeParse({ name: "\u200B".repeat(5000) }).success).toBe(false);
    });

    it("rejects a name made only of invisible characters", () => {
        expect(changeNameSchema.safeParse({ name: "\u200B\u200B" }).success).toBe(false);
    });

    it("normalizes a name before applying the length limit", () => {
        const result = changeNameSchema.safeParse({ name: " Willem\u200B\n\u00A0 Kunze " });
        expect(result.success).toBe(true);
        if (result.success) expect(result.data.name).toBe("Willem Kunze");
    });

    it("accepts a name whose invisibles push it past 50 characters", () => {
        const result = changeNameSchema.safeParse({ name: "a".repeat(40) + "\u200B".repeat(20) });
        expect(result.success).toBe(true);
        if (result.success) expect(result.data.name).toBe("a".repeat(40));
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

    it("rejects a current password longer than 50 characters", () => {
        expect(changePasswordSchema.safeParse({ currentPassword: "a".repeat(51), newPassword: "12345678" }).success).toBe(false);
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

// ─── confirmRecoverySchema ─────────────────────────────────────────────────

describe("confirmRecoverySchema", () => {
    it("accepts a complete recovery body", () => {
        expect(confirmRecoverySchema.safeParse({ userId: "abc", secret: "xyz", password: "12345678" }).success).toBe(true);
    });

    it("rejects an empty userId", () => {
        expect(confirmRecoverySchema.safeParse({ userId: "", secret: "xyz", password: "12345678" }).success).toBe(false);
    });

    it("rejects an empty secret", () => {
        expect(confirmRecoverySchema.safeParse({ userId: "abc", secret: "", password: "12345678" }).success).toBe(false);
    });

    it("rejects a password shorter than 8 characters", () => {
        expect(confirmRecoverySchema.safeParse({ userId: "abc", secret: "xyz", password: "1234567" }).success).toBe(false);
    });
});