import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const usersList = vi.fn();
const getMembership = vi.fn();
const listBoardInvites = vi.fn();
const createInvite = vi.fn();
const sendMail = vi.fn();

vi.mock("@/features/board/server/authorize.server", () => ({
    parseId: (id: string) => id,
    requireSessionUser: async () => ({ $id: "u1", email: "owner@example.com" }),
    requireBoardAccess: async () => ({ board: { title: "Pasta week" }, role: "owner" }),
}));
vi.mock("@/features/auth/env.server", () => ({ serverEnv: { APP_URL: "http://localhost" } }));
vi.mock("@/features/auth/appwrite.server", () => ({ createServerUsers: () => ({ list: usersList }) }));
vi.mock("@/features/board/server/membership.server", () => ({ getMembership, listMembers: async () => [{}], accountName: () => "Owner" }));
vi.mock("@/features/board/server/invites.server", () => ({ createInvite, listBoardInvites, deleteExpiredInvites: async () => {}, inviteMail: (input: object) => input }));
vi.mock("@/features/mail/mail.server", () => ({ sendMail }));
vi.mock("@/features/board/server/boardRateLimit.server", () => ({ boardRateLimit: () => null }));

const { POST } = await import("./route");

const invite = (email: string) => POST(
    new NextRequest("http://localhost", { method: "POST", body: JSON.stringify({ email, role: "viewer" }) }),
    { params: Promise.resolve({ id: "b1" }) }
);

beforeEach(() => {
    usersList.mockReset().mockResolvedValue({ users: [] });
    getMembership.mockReset().mockResolvedValue(null);
    listBoardInvites.mockReset().mockResolvedValue([]);
    createInvite.mockReset().mockImplementation(async (boardId, email, role) => ({ invite: { $id: "i1", boardId, email, role, invitedBy: "u1" }, token: "t1" }));
    sendMail.mockReset().mockResolvedValue(true);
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

    it("mails a link to the invite page that carries the token", async () => {
        await invite("a@example.com");

        expect(sendMail.mock.lastCall?.[0]).toMatchObject({ to: "a@example.com", link: "http://localhost/invite/i1?token=t1", role: "viewer", boardTitle: "Pasta week" });
    });

    it("keeps the invite when the mail can't be sent", async () => {
        sendMail.mockResolvedValue(false);

        const response = await invite("a@example.com");

        expect(response.status).toBe(201);
        expect(await response.json()).toMatchObject({ invite: { $id: "i1" }, mailSent: false });
    });
});
