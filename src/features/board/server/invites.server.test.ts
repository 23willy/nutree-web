import { describe, it, expect, vi } from "vitest";
import { createHash } from "node:crypto";
import { AppwriteException } from "node-appwrite";

const getRow = vi.fn();
const createRow = vi.fn();

vi.mock("@/features/auth/env.server", () => ({ serverEnv: {} }));
vi.mock("@/features/board/server/tablesdb.server", () => ({ DATABASE_ID: "db", BOARDS_TABLE: "boards", INVITES_TABLE: "invites" }));
vi.mock("@/features/board/server/membership.server", () => ({}));
vi.mock("@/features/auth/appwrite.server", () => ({ createServerTablesDB: () => ({ getRow, createRow }) }));

const { createInvite, findOwnInvite, getInvite } = await import("./invites.server");

const daysAgo = (days: number) => ({ $id: "i1", $createdAt: new Date(Date.now() - days * 86_400_000).toISOString() });

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

const row = (tokenHash: string | null) => ({ ...daysAgo(1), email: "a@example.com", tokenHash });

describe("invites.server", () => {
    it("treats invites older than 30 days as gone", async () => {
        getRow.mockResolvedValueOnce(daysAgo(29)).mockResolvedValueOnce(daysAgo(31));

        await expect(getInvite("i1")).resolves.not.toBeNull();
        await expect(getInvite("i1")).resolves.toBeNull();
    });

    it("answers 409 board.inviteExists for a duplicate email on the board", async () => {
        createRow.mockRejectedValue(new AppwriteException("duplicate", 409));

        await expect(createInvite("b1", "a@example.com", "viewer", "u1")).rejects.toMatchObject({ key: "board.inviteExists" });
    });

    it("stores only the hash of the token it returns", async () => {
        createRow.mockImplementation(async ({ data }) => ({ $id: "i1", ...data }));

        const { token } = await createInvite("b1", "a@example.com", "viewer", "u1");

        expect(createRow.mock.lastCall?.[0].data.tokenHash).toBe(hash(token));
    });

    it("finds an invite by its token, whatever email is signed in", async () => {
        getRow.mockResolvedValue(row(hash("t1")));

        await expect(findOwnInvite("i1", "t1", "b@example.com")).resolves.not.toBeNull();
        await expect(findOwnInvite("i1", "wrong", "a@example.com")).resolves.toBeNull();
    });

    it("rejects a token for an invite created without one", async () => {
        getRow.mockResolvedValue(row(null));

        await expect(findOwnInvite("i1", "t1", "a@example.com")).resolves.toBeNull();
    });

    it("finds an invite by email when there is no token", async () => {
        getRow.mockResolvedValue(row(hash("t1")));

        await expect(findOwnInvite("i1", undefined, "A@example.com")).resolves.not.toBeNull();
        await expect(findOwnInvite("i1", undefined, "b@example.com")).resolves.toBeNull();
        await expect(findOwnInvite("i1", undefined, undefined)).resolves.toBeNull();
    });
});
