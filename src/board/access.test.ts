import { describe, it, expect } from "vitest";
import { boardAccess } from "./access";
import { buildRoomId } from "./roomId";

// Phase 1: a user owns exactly the rooms under their own prefix. These tests pin
// the grant shape, because the auth route feeds it straight into session.allow().

// ─── grantsFor ─────────────────────────────────────────────────────────────

describe("grantsFor", () => {
    it("grants write on the user's own prefix only", async () => {
        expect(await boardAccess.grantsFor("user1")).toEqual([
            { pattern: "nutree:board:user1:*", access: "write" },
        ]);
    });

    it("keeps the separator before the wildcard so a longer id cannot match", async () => {
        const [grant] = await boardAccess.grantsFor("user1");
        const prefix = grant.pattern.replace("*", "");
        expect(buildRoomId({ ownerId: "user1", boardId: "weekly" }).startsWith(prefix)).toBe(true);
        expect(buildRoomId({ ownerId: "user10", boardId: "weekly" }).startsWith(prefix)).toBe(false);
    });
});

// ─── accessFor ─────────────────────────────────────────────────────────────

describe("accessFor", () => {
    it("grants write on a room the user owns", async () => {
        const room = buildRoomId({ ownerId: "user1", boardId: "weekly" });
        expect(await boardAccess.accessFor("user1", room)).toBe("write");
    });

    it("denies a room owned by someone else", async () => {
        const room = buildRoomId({ ownerId: "user2", boardId: "weekly" });
        expect(await boardAccess.accessFor("user1", room)).toBe("none");
    });

    it("denies an id whose owner segment merely starts with the user id", async () => {
        const room = buildRoomId({ ownerId: "user10", boardId: "weekly" });
        expect(await boardAccess.accessFor("user1", room)).toBe("none");
    });

    it("denies the liveblocks example room", async () => {
        expect(await boardAccess.accessFor("user1", "liveblocks:examples:nextjs-tiptap-advanced"))
            .toBe("none");
    });

    it("denies the old two-part room shape", async () => {
        expect(await boardAccess.accessFor("user1", "nutree:board:weekly")).toBe("none");
    });

    it("denies malformed and empty room ids", async () => {
        expect(await boardAccess.accessFor("user1", "")).toBe("none");
        expect(await boardAccess.accessFor("user1", "garbage")).toBe("none");
    });
});
