import { describe, it, expect, vi, beforeEach } from "vitest";
import { BoardError } from "@/features/board/utils/errors";

const runTransaction = vi.fn();
const getRow = vi.fn();
const listRows = vi.fn();
const createDocument = vi.fn();
const deleteDocument = vi.fn();
const notifyAccessChanged = vi.fn();

vi.mock("@/features/board/server/tablesdb.server", () => ({
    DATABASE_ID: "db",
    BOARDS_TABLE: "boards",
    MEMBERS_TABLE: "members",
    INVITES_TABLE: "invites",
    runTransaction: (...args: unknown[]) => runTransaction(...args),
}));
vi.mock("@/features/auth/appwrite.server", () => ({
    createServerTablesDB: () => ({
        getRow: (...args: unknown[]) => getRow(...args),
        listRows: (...args: unknown[]) => listRows(...args),
    }),
}));
vi.mock("@/features/board/collaboration.server", () => ({
    createDocument: (...args: unknown[]) => createDocument(...args),
    deleteDocument: (...args: unknown[]) => deleteDocument(...args),
    notifyAccessChanged: (...args: unknown[]) => notifyAccessChanged(...args),
}));

const { createBoard, deleteBoard } = await import("./boards.server");

const row = { $id: "b1", $updatedAt: "2026-09-14T00:00:00.000Z", ownerId: "u1", title: "board", description: "", wordCount: 0, characterCount: 0 };

beforeEach(() => {
    runTransaction.mockReset().mockResolvedValue(undefined);
    getRow.mockReset().mockResolvedValue(row);
    listRows.mockReset().mockResolvedValue({ rows: [] });
    createDocument.mockReset().mockResolvedValue(undefined);
    deleteDocument.mockReset().mockResolvedValue(undefined);
    notifyAccessChanged.mockReset().mockResolvedValue(undefined);
    vi.spyOn(console, "error").mockImplementation(() => {});
});

// A board row without a document opens a broken editor, and a document without a board row keeps
// granting write to a board nobody can see: these tests pin the order and the cleanup.

// ─── createBoard ───────────────────────────────────────────────────────────

describe("createBoard", () => {
    it("creates the board and owner rows, then the document for that same board id", async () => {
        await createBoard("u1", "board");

        const [ops] = runTransaction.mock.calls[0];
        const boardOp = ops.find((op: { tableId: string }) => op.tableId === "boards");
        const memberOp = ops.find((op: { tableId: string }) => op.tableId === "members");

        expect(boardOp).toMatchObject({ action: "create", data: { ownerId: "u1", title: "board" } });
        expect(memberOp).toMatchObject({ action: "create", data: { boardId: boardOp.rowId, userId: "u1", role: "owner", invitedBy: "u1" } });
        expect(createDocument).toHaveBeenCalledWith(boardOp.rowId, "u1");
    });

    it("creates the document only after the rows are committed", async () => {
        await createBoard("u1", "board");

        expect(runTransaction.mock.invocationCallOrder[0]).toBeLessThan(createDocument.mock.invocationCallOrder[0]);
    });

    it("returns the stored board", async () => {
        await expect(createBoard("u1", "board")).resolves.toMatchObject({ $id: "b1", title: "board" });
    });

    it("does not create a document when the transaction fails", async () => {
        runTransaction.mockRejectedValue(new Error("appwrite down"));

        await expect(createBoard("u1", "board")).rejects.toThrow("appwrite down");
        expect(createDocument).not.toHaveBeenCalled();
    });

    it("deletes both created rows and answers 502 board.documentCreationFailed when the document fails", async () => {
        createDocument.mockRejectedValue(new Error("liveblocks down"));

        await expect(createBoard("u1", "board")).rejects.toMatchObject({ status: 502, key: "board.documentCreationFailed" });

        const [created] = runTransaction.mock.calls[0];
        const [cleanup] = runTransaction.mock.calls[1];
        expect(cleanup).toHaveLength(2);
        expect(cleanup).toEqual(expect.arrayContaining(
            created.map((op: { tableId: string; rowId: string }) => ({ action: "delete", tableId: op.tableId, rowId: op.rowId })),
        ));
        expect(getRow).not.toHaveBeenCalled();
    });

    it("still answers board.documentCreationFailed when the cleanup itself fails", async () => {
        createDocument.mockRejectedValue(new Error("liveblocks down"));
        runTransaction.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("appwrite down"));

        const error = await createBoard("u1", "board").catch((e: unknown) => e);
        expect(error).toBeInstanceOf(BoardError);
        expect(error).toMatchObject({ status: 502, key: "board.documentCreationFailed" });
    });
});

// ─── deleteBoard ───────────────────────────────────────────────────────────

describe("deleteBoard", () => {
    beforeEach(() => {
        listRows.mockResolvedValue({ rows: [{ $id: "m1" }, { $id: "m2" }] });
    });

    it("deletes the document before deleting any rows", async () => {
        await deleteBoard("b1");

        expect(deleteDocument).toHaveBeenCalledWith("b1");
        expect(deleteDocument.mock.invocationCallOrder[0]).toBeLessThan(runTransaction.mock.invocationCallOrder[0]);
    });

    it("deletes every member row, invite row and the board row in one transaction", async () => {
        listRows.mockResolvedValueOnce({ rows: [{ $id: "m1" }, { $id: "m2" }] }).mockResolvedValueOnce({ rows: [{ $id: "i1" }] });

        await deleteBoard("b1");

        expect(runTransaction).toHaveBeenCalledTimes(1);
        const [ops] = runTransaction.mock.calls[0];
        expect(ops).toHaveLength(4);
        expect(ops).toEqual(expect.arrayContaining([
            { action: "delete", tableId: "members", rowId: "m1" },
            { action: "delete", tableId: "members", rowId: "m2" },
            { action: "delete", tableId: "invites", rowId: "i1" },
            { action: "delete", tableId: "boards", rowId: "b1" },
        ]));
    });

    it("notifies the collaboration server only after the rows are deleted, so reconnecting clients fail auth", async () => {
        await deleteBoard("b1");

        expect(notifyAccessChanged).toHaveBeenCalledWith("b1", "");
        expect(runTransaction.mock.invocationCallOrder[0]).toBeLessThan(notifyAccessChanged.mock.invocationCallOrder[0]);
    });

    it("keeps the rows when the document delete fails, so the delete can be retried", async () => {
        deleteDocument.mockRejectedValue(new Error("liveblocks down"));

        await expect(deleteBoard("b1")).rejects.toThrow("liveblocks down");
        expect(runTransaction).not.toHaveBeenCalled();
    });
});