import { describe, it, expect } from "vitest";
import { buildRoomId, isValidRoomSegment, parseRoomId } from "./roomId";

// Room ids name the liveblocks room a permission is attached to: a segment that slips past
// validation could address a different room, so the reject cases matter more than the accepts.

// ─── isValidRoomSegment ────────────────────────────────────────────────────

describe("isValidRoomSegment", () => {
    it("accepts appwrite-style ids", () => {
        expect(isValidRoomSegment("68a1f2c3d4e5f6a7b8c9")).toBe(true);
        expect(isValidRoomSegment("a_b-1")).toBe(true);
        expect(isValidRoomSegment("a")).toBe(true);
    });

    it("rejects an empty segment", () => {
        expect(isValidRoomSegment("")).toBe(false);
    });

    it("rejects a non-alphanumeric first character", () => {
        expect(isValidRoomSegment("-leading")).toBe(false);
        expect(isValidRoomSegment("_leading")).toBe(false);
        expect(isValidRoomSegment("----")).toBe(false);
    });

    it("rejects separators that would forge a room id", () => {
        expect(isValidRoomSegment("has:colon")).toBe(false);
        expect(isValidRoomSegment("has space")).toBe(false);
        expect(isValidRoomSegment("has/slash")).toBe(false);
        expect(isValidRoomSegment("wild*card")).toBe(false);
    });

    it("caps the segment at 64 characters", () => {
        expect(isValidRoomSegment("a".repeat(64))).toBe(true);
        expect(isValidRoomSegment("a".repeat(65))).toBe(false);
    });
});

// ─── buildRoomId ───────────────────────────────────────────────────────────

describe("buildRoomId", () => {
    it("builds a namespaced board id", () => {
        expect(buildRoomId("68a1f2c3d4e5f6a7b8c9")).toBe("nutree:board:68a1f2c3d4e5f6a7b8c9");
    });

    it("throws rather than emitting an id with an invalid segment", () => {
        expect(() => buildRoomId("bad:id")).toThrow();
        expect(() => buildRoomId("")).toThrow();
        expect(() => buildRoomId("-board")).toThrow();
    });
});

// ─── parseRoomId ───────────────────────────────────────────────────────────

describe("parseRoomId", () => {
    it("round-trips with buildRoomId", () => {
        expect(parseRoomId(buildRoomId("board1"))).toEqual({ boardId: "board1" });
    });

    it("returns null for the old four-part owner-scoped shape", () => {
        expect(parseRoomId("nutree:board:user1:weekly")).toBeNull();
    });

    it("returns null for the liveblocks example room", () => {
        expect(parseRoomId("liveblocks:examples:nextjs-tiptap-advanced")).toBeNull();
    });

    it("returns null for a foreign namespace", () => {
        expect(parseRoomId("other:board:board1")).toBeNull();
    });

    it("returns null for too few parts", () => {
        expect(parseRoomId("nutree:board")).toBeNull();
    });

    it("returns null for an empty or invalid board segment", () => {
        expect(parseRoomId("nutree:board:")).toBeNull();
        expect(parseRoomId("nutree:board:-board")).toBeNull();
    });
});