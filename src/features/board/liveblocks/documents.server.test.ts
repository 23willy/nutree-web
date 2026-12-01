import { describe, it, expect, vi, beforeEach } from "vitest";
import { LiveblocksError } from "@liveblocks/node";

const upsertRoom = vi.fn();
const updateRoom = vi.fn();
const deleteRoom = vi.fn();

vi.mock("@/features/board/liveblocks/liveblocks.server", () => ({
    getLiveblocks: () => ({
        upsertRoom: (...args: unknown[]) => upsertRoom(...args),
        updateRoom: (...args: unknown[]) => updateRoom(...args),
        deleteRoom: (...args: unknown[]) => deleteRoom(...args),
    }),
}));

const documents = await import("./documents.server");

function liveblocksError(status: number) {
    return LiveblocksError.from(new Response(JSON.stringify({ error: "x", message: "x" }), { status }));
}

beforeEach(() => {
    upsertRoom.mockReset().mockResolvedValue({});
    updateRoom.mockReset().mockResolvedValue({});
    deleteRoom.mockReset().mockResolvedValue(undefined);
});

// Liveblocks permissions are what liveblocks enforces on the socket, so these tests pin the exact
// accesses written: a stray default access or a wrong role mapping opens a board to strangers.

// ─── createDocument ────────────────────────────────────────────────────────────

describe("createDocument", () => {
    it("upserts the board's document with the owner on write and no default access", async () => {
        await documents.createDocument("b1", "u1");

        expect(upsertRoom).toHaveBeenCalledWith("nutree:board:b1", {
            update: { defaultAccesses: [], usersAccesses: { u1: ["*:write"] } },
        });
    });

    it("rejects an invalid board id before calling liveblocks", async () => {
        await expect(documents.createDocument("bad:id", "u1")).rejects.toThrow();
        expect(upsertRoom).not.toHaveBeenCalled();
    });

    it("propagates a liveblocks failure so createBoard can roll back", async () => {
        upsertRoom.mockRejectedValue(await liveblocksError(500));

        await expect(documents.createDocument("b1", "u1")).rejects.toBeInstanceOf(LiveblocksError);
    });
});

// ─── setAccess ─────────────────────────────────────────────────────────

describe("setAccess", () => {
    it("writes write access for an editor", async () => {
        await documents.setAccess("b1", "u2", "editor");

        expect(updateRoom).toHaveBeenCalledWith("nutree:board:b1", { usersAccesses: { u2: ["*:write"] } });
    });

    it("writes read-only access for a viewer", async () => {
        await documents.setAccess("b1", "u2", "viewer");

        expect(updateRoom).toHaveBeenCalledWith("nutree:board:b1", { usersAccesses: { u2: ["*:read"] } });
    });

    it("revokes access with null when the role is removed", async () => {
        await documents.setAccess("b1", "u2", null);

        expect(updateRoom).toHaveBeenCalledWith("nutree:board:b1", { usersAccesses: { u2: null } });
    });

    it("touches only the given user's entry", async () => {
        await documents.setAccess("b1", "u2", "viewer");

        const [, params] = updateRoom.mock.calls[0];
        expect(Object.keys(params.usersAccesses)).toEqual(["u2"]);
        expect(params).not.toHaveProperty("defaultAccesses");
    });
});

// ─── deleteDocument ────────────────────────────────────────────────────────────

describe("deleteDocument", () => {
    it("deletes the board's document", async () => {
        await documents.deleteDocument("b1");

        expect(deleteRoom).toHaveBeenCalledWith("nutree:board:b1");
    });

    it("treats an already-missing document as deleted", async () => {
        deleteRoom.mockRejectedValue(await liveblocksError(404));

        await expect(documents.deleteDocument("b1")).resolves.toBeUndefined();
    });

    it("rethrows any other liveblocks failure so deleteBoard keeps its rows", async () => {
        deleteRoom.mockRejectedValue(await liveblocksError(500));

        await expect(documents.deleteDocument("b1")).rejects.toMatchObject({ status: 500 });
    });
});