import { describe, it, expect, vi, beforeEach } from "vitest";
import { BoardError } from "@/features/board/utils/errors";
import { userColorFromId } from "@/features/board/utils/userColor";

const requireSessionUser = vi.fn();
const identifyUser = vi.fn();

vi.mock("@/features/board/server/authorize.server", () => ({ requireSessionUser: () => requireSessionUser() }));
vi.mock("@/features/board/liveblocks/liveblocks.server", () => ({
    getLiveblocks: () => ({ identifyUser: (...args: unknown[]) => identifyUser(...args) }),
}));

const { POST } = await import("./route");

const user = { $id: "u1", name: "Willem", email: "w@example.com" };

beforeEach(() => {
    requireSessionUser.mockReset().mockResolvedValue(user);
    identifyUser.mockReset().mockResolvedValue({ status: 200, body: '{"token":"t"}' });
    vi.spyOn(console, "error").mockImplementation(() => {});
});

// This route is the only place a liveblocks identity is minted: the id must come from the
// session and nothing else, and it must never attach a group that could carry extra access.

// ─── POST ──────────────────────────────────────────────────────────────────

describe("POST /api/board/liveblocks-auth", () => {
    it("identifies the session user with no groups and their name and color", async () => {
        await POST();

        expect(identifyUser).toHaveBeenCalledWith(
            { userId: "u1", groupIds: [] },
            { userInfo: { name: "Willem", color: userColorFromId("u1") } },
        );
    });

    it("passes the liveblocks token body and status straight through", async () => {
        const response = await POST();

        expect(response.status).toBe(200);
        await expect(response.text()).resolves.toBe('{"token":"t"}');
    });

    it("passes a liveblocks error status through instead of masking it as 200", async () => {
        identifyUser.mockResolvedValue({ status: 403, body: '{"error":"forbidden"}' });

        const response = await POST();

        expect(response.status).toBe(403);
    });

    it("answers 401 auth.unknown without minting anything when there is no session", async () => {
        requireSessionUser.mockRejectedValue(new BoardError(401, "auth.unknown"));

        const response = await POST();

        expect(response.status).toBe(401);
        await expect(response.json()).resolves.toEqual({ error: "auth.unknown" });
        expect(identifyUser).not.toHaveBeenCalled();
    });

    it("answers 500 board.unknown when liveblocks cannot be reached", async () => {
        identifyUser.mockRejectedValue(new Error("network down"));

        const response = await POST();

        expect(response.status).toBe(500);
        await expect(response.json()).resolves.toEqual({ error: "board.unknown" });
    });
});