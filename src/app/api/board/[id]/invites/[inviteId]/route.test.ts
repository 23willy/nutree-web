import { describe, it, expect, vi } from "vitest";
import { NextRequest } from "next/server";

const deleteInvite = vi.fn();

vi.mock("@/features/board/server/authorize.server", () => ({
    parseId: (id: string) => id,
    requireSessionUser: async () => ({ $id: "u1" }),
    requireBoardRole: async () => ({ role: "owner" }),
}));
vi.mock("@/features/board/server/invites.server", () => ({ getInvite: async () => ({ $id: "i1", boardId: "other" }), deleteInvite }));
vi.mock("@/features/board/server/boardRateLimit.server", () => ({ boardRateLimit: () => null }));

const { DELETE } = await import("./route");

describe("DELETE /api/board/[id]/invites/[inviteId]", () => {
    it("won't revoke an invite of another board", async () => {
        const response = await DELETE(new NextRequest("http://localhost", { method: "DELETE" }), { params: Promise.resolve({ id: "b1", inviteId: "i1" }) });

        expect(response.status).toBe(404);
        expect(deleteInvite).not.toHaveBeenCalled();
    });
});
