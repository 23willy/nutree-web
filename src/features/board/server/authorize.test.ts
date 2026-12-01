import { describe, it, expect, vi, beforeEach } from "vitest";
import { BoardError } from "@/features/board/utils/errors";
import { BoardRole } from "@/features/board/types";

const getMembership = vi.fn();
const getBoard = vi.fn();
const getSessionUser = vi.fn();

vi.mock("@/features/board/server/membership.server", () => ({ getMembership: (...args: unknown[]) => getMembership(...args) }));
vi.mock("@/features/board/server/boards.server", () => ({ getBoard: (...args: unknown[]) => getBoard(...args) }));
vi.mock("@/features/auth/session.server", () => ({ getSessionUser: () => getSessionUser() }));

const { hasRole, parseId, requireSessionUser, requireBoardRole, requireBoardAccess } = await import("./authorize.server");

const board = { $id: "b1", $updatedAt: "2026-09-10T00:00:00.000Z", ownerId: "u1", title: "board", description: "", wordCount: 0, characterCount: 0 };

function membership(role: BoardRole) {
    return { $id: "m1", boardId: "b1", userId: "u1", role, invitedBy: "u1" };
}

beforeEach(() => {
    getMembership.mockReset();
    getBoard.mockReset();
    getSessionUser.mockReset();
    getBoard.mockResolvedValue(board);
});

// ─── parseId ───────────────────────────────────────────────────────────────

describe("parseId", () => {
    it("404s a malformed id with the given key", () => {
        expect(() => parseId("abc!", "board.inviteNotFound")).toThrow(expect.objectContaining({ status: 404, key: "board.inviteNotFound" }));
    });
});

// ─── hasRole ───────────────────────────────────────────────────────────────

describe("hasRole", () => {
    it("accepts a role equal to the minimum", () => {
        expect(hasRole("viewer", "viewer")).toBe(true);
        expect(hasRole("editor", "editor")).toBe(true);
        expect(hasRole("owner", "owner")).toBe(true);
    });

    it("accepts a role above the minimum", () => {
        expect(hasRole("owner", "viewer")).toBe(true);
        expect(hasRole("owner", "editor")).toBe(true);
        expect(hasRole("editor", "viewer")).toBe(true);
    });

    it("rejects a role below the minimum", () => {
        expect(hasRole("viewer", "editor")).toBe(false);
        expect(hasRole("viewer", "owner")).toBe(false);
        expect(hasRole("editor", "owner")).toBe(false);
    });
});

// ─── requireSessionUser ────────────────────────────────────────────────────

describe("requireSessionUser", () => {
    it("returns the signed-in user", async () => {
        const user = { $id: "u1", name: "Willem", email: "w@example.com" };
        getSessionUser.mockResolvedValue(user);

        await expect(requireSessionUser()).resolves.toEqual(user);
    });

    it("throws 401 auth.unknown when there is no session", async () => {
        getSessionUser.mockResolvedValue(null);

        await expect(requireSessionUser()).rejects.toMatchObject({ status: 401, key: "auth.unknown" });
    });

    it("throws a BoardError so routes can hand it to boardErrorResponse", async () => {
        getSessionUser.mockResolvedValue(null);

        await expect(requireSessionUser()).rejects.toBeInstanceOf(BoardError);
    });
});

// ─── requireBoardRole ──────────────────────────────────────────────────────

describe("requireBoardRole", () => {
    it("returns the caller's membership record", async () => {
        getMembership.mockResolvedValue(membership("editor"));

        await expect(requireBoardRole("b1", "u1", "editor")).resolves.toEqual(membership("editor"));
    });

    it("answers 404 board.notFound when the caller is not a member", async () => {
        getMembership.mockResolvedValue(null);

        await expect(requireBoardRole("b1", "u2", "viewer")).rejects.toMatchObject({ status: 404, key: "board.notFound" });
    });

    it("answers 403 board.forbidden when the role is below the minimum", async () => {
        getMembership.mockResolvedValue(membership("viewer"));

        await expect(requireBoardRole("b1", "u1", "editor")).rejects.toMatchObject({ status: 403, key: "board.forbidden" });
    });

    it("never loads the board row", async () => {
        getMembership.mockResolvedValue(membership("owner"));

        await requireBoardRole("b1", "u1", "owner");
        expect(getBoard).not.toHaveBeenCalled();
    });
});

// ─── requireBoardAccess ────────────────────────────────────────────────────

describe("requireBoardAccess", () => {
    it("returns the board and the caller's own role", async () => {
        getMembership.mockResolvedValue(membership("editor"));

        await expect(requireBoardAccess("b1", "u1", "editor")).resolves.toEqual({ board, role: "editor" });
    });

    it("lets a role above the minimum through", async () => {
        getMembership.mockResolvedValue(membership("owner"));

        await expect(requireBoardAccess("b1", "u1", "viewer")).resolves.toMatchObject({ role: "owner" });
    });

    it("answers 404 board.notFound when the caller is not a member", async () => {
        getMembership.mockResolvedValue(null);

        await expect(requireBoardAccess("b1", "u2", "viewer")).rejects.toMatchObject({ status: 404, key: "board.notFound" });
    });

    it("never loads the board for a non-member, so a stranger cannot probe which ids exist", async () => {
        getMembership.mockResolvedValue(null);

        await expect(requireBoardAccess("b1", "u2", "viewer")).rejects.toThrow();
        expect(getBoard).not.toHaveBeenCalled();
    });

    it("answers 403 board.forbidden when the role is below the minimum", async () => {
        getMembership.mockResolvedValue(membership("viewer"));

        await expect(requireBoardAccess("b1", "u1", "editor")).rejects.toMatchObject({ status: 403, key: "board.forbidden" });
    });

    it("does not load the board when the role check fails", async () => {
        getMembership.mockResolvedValue(membership("editor"));

        await expect(requireBoardAccess("b1", "u1", "owner")).rejects.toThrow();
        expect(getBoard).not.toHaveBeenCalled();
    });

    it("propagates a 404 from getBoard when the membership row outlives the board", async () => {
        getMembership.mockResolvedValue(membership("owner"));
        getBoard.mockRejectedValue(new BoardError(404, "board.notFound"));

        await expect(requireBoardAccess("b1", "u1", "owner")).rejects.toMatchObject({ status: 404, key: "board.notFound" });
    });
});
