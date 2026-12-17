import { describe, it, expect, vi } from "vitest";

const listInvitesForEmail = vi.fn(async () => [{ $id: "i1" }]);

vi.mock("@/features/board/server/authorize.server", () => ({ requireSessionUser: async () => ({ $id: "u2", email: "A@example.com", emailVerification: true }) }));
vi.mock("@/features/board/server/invites.server", () => ({ listInvitesForEmail, toReceivedInvites: async (invites: unknown[]) => invites }));
vi.mock("@/features/board/server/boardRateLimit.server", () => ({ boardRateLimit: () => null }));

const { GET } = await import("./route");

describe("GET /api/board/invites", () => {
    it("looks invites up by the lower-cased session email", async () => {
        expect(await (await GET()).json()).toEqual([{ $id: "i1" }]);
        expect(listInvitesForEmail).toHaveBeenCalledWith("a@example.com");
    });
});
