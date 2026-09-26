import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const requireSessionUser = vi.fn();
const getInvite = vi.fn();
const deleteInvite = vi.fn();
const getMembership = vi.fn();
const addMember = vi.fn();
const removeMember = vi.fn();
const setRoomAccess = vi.fn();

vi.mock("@/board/authorize.server", () => ({ parseId: (id: string) => id, requireSessionUser }));
vi.mock("@/board/invites.server", () => ({ getInvite, deleteInvite }));
vi.mock("@/board/membership.server", () => ({ getMembership, addMember, removeMember, listMembers: async () => [] }));
vi.mock("@/board/room.server", () => ({ setRoomAccess }));
vi.mock("@/board/rateLimit.server", () => ({ boardRateLimit: () => null }));

const { POST } = await import("./route");

const accept = () => POST(new NextRequest("http://localhost", { method: "POST" }), { params: Promise.resolve({ inviteId: "i1" }) });

beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    requireSessionUser.mockResolvedValue({ $id: "u2", email: "A@example.com" });
    getInvite.mockResolvedValue({ $id: "i1", boardId: "b1", email: "a@example.com", role: "editor", invitedBy: "u1" });
    getMembership.mockResolvedValue(null);
    removeMember.mockResolvedValue(undefined);
});

describe("POST /api/board/invites/[inviteId]", () => {
    it("joins with the invited role and clears the invite", async () => {
        expect((await accept()).status).toBe(204);
        expect(addMember).toHaveBeenCalledWith("b1", "u2", "editor", "u1");
        expect(setRoomAccess).toHaveBeenCalledWith("b1", "u2", "editor");
        expect(deleteInvite).toHaveBeenCalledWith("i1");
    });

    it("404s for someone else's invite", async () => {
        requireSessionUser.mockResolvedValue({ $id: "u3", email: "b@example.com" });

        expect((await accept()).status).toBe(404);
        expect(addMember).not.toHaveBeenCalled();
    });

    it("only clears the invite for an existing member", async () => {
        getMembership.mockResolvedValue({ role: "viewer" });

        expect((await accept()).status).toBe(204);
        expect(addMember).not.toHaveBeenCalled();
        expect(deleteInvite).toHaveBeenCalled();
    });

    it("rolls the member back and keeps the invite when room access fails", async () => {
        setRoomAccess.mockRejectedValueOnce(new Error("liveblocks down"));

        expect((await accept()).status).toBe(502);
        expect(removeMember).toHaveBeenCalledWith("b1", "u2");
        expect(deleteInvite).not.toHaveBeenCalled();
    });
});
