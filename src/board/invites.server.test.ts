import { describe, it, expect, vi } from "vitest";
import { AppwriteException } from "node-appwrite";

const getRow = vi.fn();
const createRow = vi.fn();

vi.mock("@/board/tablesdb.server", () => ({ DATABASE_ID: "db", BOARDS_TABLE: "boards", INVITES_TABLE: "invites" }));
vi.mock("@/board/membership.server", () => ({}));
vi.mock("@/core/auth/appwrite.server", () => ({ createServerTablesDB: () => ({ getRow, createRow }) }));

const { createInvite, getInvite } = await import("./invites.server");

const daysAgo = (days: number) => ({ $id: "i1", $createdAt: new Date(Date.now() - days * 86_400_000).toISOString() });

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
});
