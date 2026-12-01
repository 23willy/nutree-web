import { describe, it, expect, vi, beforeEach } from "vitest";
import { AppwriteException } from "node-appwrite";

const createRow = vi.fn();
const deleteRow = vi.fn();
const fetchMock = vi.fn();

vi.mock("@/features/auth/appwrite.server", () => ({
    createServerTablesDB: () => ({
        createRow: (...args: unknown[]) => createRow(...args),
        deleteRow: (...args: unknown[]) => deleteRow(...args),
    }),
}));
vi.mock("@/features/board/server/tablesdb.server", () => ({
    DATABASE_ID: "db",
    DOCUMENTS_TABLE: "documents",
}));
vi.mock("@/features/auth/env.server", () => ({
    serverEnv: { COLLABORATION_URL: "http://collab.test", COLLABORATION_INTERNAL_SECRET: "secret" },
}));

vi.stubGlobal("fetch", (...args: unknown[]) => fetchMock(...args));

const documents = await import("./documents.server");

beforeEach(() => {
    createRow.mockReset().mockResolvedValue({});
    deleteRow.mockReset().mockResolvedValue({});
    fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
});

// the collaboration server only updates rows, so a missing or lingering documents row decides whether a board saves or a deleted board's text survives.

// ─── createDocument ────────────────────────────────────────────────────────────

describe("createDocument", () => {
    it("creates the board's empty documents row under the board id", async () => {
        await documents.createDocument("b1");

        expect(createRow).toHaveBeenCalledWith({ databaseId: "db", tableId: "documents", rowId: "b1", data: { state: null } });
    });

    it("rejects an invalid board id before calling appwrite", async () => {
        await expect(documents.createDocument("bad:id")).rejects.toThrow();
        expect(createRow).not.toHaveBeenCalled();
    });
});

// ─── deleteDocument ────────────────────────────────────────────────────────────

describe("deleteDocument", () => {
    it("deletes the board's documents row", async () => {
        await documents.deleteDocument("b1");

        expect(deleteRow).toHaveBeenCalledWith({ databaseId: "db", tableId: "documents", rowId: "b1" });
    });

    it("treats an already-missing row as deleted", async () => {
        deleteRow.mockRejectedValue(new AppwriteException("not found", 404));

        await expect(documents.deleteDocument("b1")).resolves.toBeUndefined();
    });

    it("rethrows any other failure so deleteBoard keeps its rows", async () => {
        deleteRow.mockRejectedValue(new AppwriteException("down", 500));

        await expect(documents.deleteDocument("b1")).rejects.toMatchObject({ code: 500 });
    });
});

// ─── notifyAccessChanged ───────────────────────────────────────────────────────

describe("notifyAccessChanged", () => {
    it("posts the board id to the collaboration server with the internal secret", async () => {
        await documents.notifyAccessChanged("b1");

        expect(fetchMock).toHaveBeenCalledWith("http://collab.test/access-changed", {
            method: "POST",
            headers: { Authorization: "Bearer secret" },
            body: JSON.stringify({ boardId: "b1" }),
        });
    });

    it("never throws when the collaboration server refuses", async () => {
        fetchMock.mockResolvedValue(new Response(null, { status: 401 }));

        await expect(documents.notifyAccessChanged("b1")).resolves.toBeUndefined();
    });

    it("never throws when the collaboration server is unreachable", async () => {
        fetchMock.mockRejectedValue(new TypeError("fetch failed"));

        await expect(documents.notifyAccessChanged("b1")).resolves.toBeUndefined();
    });
});
