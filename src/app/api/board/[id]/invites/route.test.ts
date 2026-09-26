import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const usersList = vi.fn();
const getMembership = vi.fn();
const listBoardInvites = vi.fn();
const createInvite = vi.fn();

vi.mock("@/board/authorize.server", () => ({
    parseId: (id: string) => id,
    requireSessionUser: async () => ({ $id: "u1", email: "owner@example.com" }),
    requireBoardRole: async () => ({ role: "owner" }),
}));
vi.mock("@/core/auth/appwrite.server", () => ({ createServerUsers: () => ({ list: usersList }) }));
vi.mock("@/board/membership.server", () => ({ getMembership, listMembers: async () => [{}] }));
vi.mock("@/board/invites.server", () => ({ createInvite, listBoardInvites, deleteExpiredInvites: async () => {} }));
vi.mock("@/board/rateLimit.server", () => ({ boardRateLimit: () => null }));

const { POST } = await import("./route");

const invite = (email: string) => POST(
    new NextRequest("http://localhost", { method: "POST", body: JSON.stringify({ email, role: "viewer" }) }),
    { params: Promise.resolve({ id: "b1" }) }
);

beforeEach(() => {
    usersList.mockReset().mockResolvedValue({ users: [] });
    getMembership.mockReset().mockResolvedValue(null);
    listBoardInvites.mockReset().mockResolvedValue([]);
    createInvite.mockReset().mockImplementation(async (boardId, email, role) => ({ $id: "i1", boardId, email, role, invitedBy: "u1" }));
});

describe("POST /api/board/[id]/invites", () => {
    it("answers the same for a registered and an unregistered email", async () => {
        const unregistered = await (await invite("a@example.com")).json();
        usersList.mockResolvedValue({ users: [{ $id: "u2", name: "Anna" }] });

        expect(await (await invite("a@example.com")).json()).toEqual(unregistered);
    });

    it("rejects the owner's own email and current members", async () => {
        expect((await invite("owner@example.com")).status).toBe(400);

        usersList.mockResolvedValue({ users: [{ $id: "u2" }] });
        getMembership.mockResolvedValue({ role: "viewer" });
        expect((await invite("a@example.com")).status).toBe(409);
        expect(createInvite).not.toHaveBeenCalled();
    });

    it("counts pending invites against the member cap", async () => {
        listBoardInvites.mockResolvedValue(Array(99).fill({}));

        expect(await (await invite("a@example.com")).json()).toEqual({ error: "board.memberLimit" });
    });
});
