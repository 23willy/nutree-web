import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const requireSessionUser = vi.fn();
const findOwnInvite = vi.fn();
const deleteInvite = vi.fn();
const getMembership = vi.fn();
const addMember = vi.fn();
const removeMember = vi.fn();
const setAccess = vi.fn();

vi.mock("@/features/board/server/authorize.server", () => ({ parseId: (id: string) => id, requireSessionUser }));
vi.mock("@/features/board/server/invites.server", () => ({ findOwnInvite, deleteInvite }));
vi.mock("@/features/board/server/membership.server", () => ({ getMembership, addMember, removeMember, listMembers: async () => [] }));
vi.mock("@/features/board/collaboration.server", () => ({ setAccess }));
vi.mock("@/features/board/server/boardRateLimit.server", () => ({ boardRateLimit: () => null }));

const { POST } = await import("./route");

const accept = (body?: unknown) => POST(
    new NextRequest("http://localhost", { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) }),
    { params: Promise.resolve({ inviteId: "i1" }) }
);

beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    requireSessionUser.mockResolvedValue({ $id: "u2", email: "A@example.com", emailVerification: true });
    findOwnInvite.mockResolvedValue({ $id: "i1", boardId: "b1", email: "a@example.com", role: "editor", invitedBy: "u1" });
    getMembership.mockResolvedValue(null);
    removeMember.mockResolvedValue(undefined);
});

describe("POST /api/board/invites/[inviteId]", () => {
    it("joins with the invited role, clears the invite and returns the board", async () => {
        const response = await accept();

        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ boardId: "b1" });
        expect(addMember).toHaveBeenCalledWith("b1", "u2", "editor", "u1");
        expect(setAccess).toHaveBeenCalledWith("b1", "u2", "editor");
        expect(deleteInvite).toHaveBeenCalledWith("i1");
    });

    it("looks the invite up by the token from the body, or by email without one", async () => {
        await accept({ token: "t1" });
        expect(findOwnInvite).toHaveBeenLastCalledWith("i1", "t1", "A@example.com");

        await accept();
        expect(findOwnInvite).toHaveBeenLastCalledWith("i1", undefined, "A@example.com");
    });

    it("asks for the mail link when the email isn't verified", async () => {
        requireSessionUser.mockResolvedValue({ $id: "u2", email: "A@example.com", emailVerification: false });

        expect((await accept()).status).toBe(403);
        expect(addMember).not.toHaveBeenCalled();

        expect((await accept({ token: "t1" })).status).toBe(200);
    });

    it("404s when the invite doesn't match", async () => {
        findOwnInvite.mockResolvedValue(null);

        expect((await accept()).status).toBe(404);
        expect(addMember).not.toHaveBeenCalled();
    });

    it("only clears the invite for an existing member", async () => {
        getMembership.mockResolvedValue({ role: "viewer" });

        expect((await accept()).status).toBe(200);
        expect(addMember).not.toHaveBeenCalled();
        expect(deleteInvite).toHaveBeenCalled();
    });

    it("rolls the member back and keeps the invite when the access update fails", async () => {
        setAccess.mockRejectedValueOnce(new Error("liveblocks down"));

        expect((await accept()).status).toBe(502);
        expect(removeMember).toHaveBeenCalledWith("b1", "u2");
        expect(deleteInvite).not.toHaveBeenCalled();
    });
});
