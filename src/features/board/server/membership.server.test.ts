import { describe, it, expect, vi } from "vitest";

vi.mock("@/features/board/server/tablesdb.server", () => ({ DATABASE_ID: "db", MEMBERS_TABLE: "members" }));
vi.mock("@/features/auth/appwrite.server", () => ({
    createServerTablesDB: () => ({ listRows: async () => ({ rows: [{ userId: "u1", role: "viewer" }] }) }),
    createServerUsers: () => ({ get: async () => ({ name: "", email: "max.mustermann@example.com" }) }),
}));

const { listMemberSummaries } = await import("./membership.server");

describe("listMemberSummaries", () => {
    it("gives emails only to the owner and falls back to the email prefix as name", async () => {
        expect(await listMemberSummaries("b1", false)).toEqual([{ userId: "u1", name: "max.mustermann", email: "", role: "viewer" }]);
        expect((await listMemberSummaries("b1", true))[0].email).toBe("max.mustermann@example.com");
    });
});
