import { describe, it, expect } from "vitest";
import {
    buildRoomId,
    isValidRoomSegment,
    parseRoomId,
    roomPrefixForOwner,
    slugifyBoardTitle,
} from "./roomId";

// Room ids are the authorization boundary: a segment that slips past validation
// becomes part of a grant pattern, so the reject cases matter more than the accepts.

// ─── isValidRoomSegment ────────────────────────────────────────────────────

describe("isValidRoomSegment", () => {
    it("accepts appwrite-style ids and slugs", () => {
        expect(isValidRoomSegment("68a1f2c3d4e5f6a7b8c9")).toBe(true);
        expect(isValidRoomSegment("weekly-planning")).toBe(true);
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

// ─── buildRoomId / parseRoomId ─────────────────────────────────────────────

describe("buildRoomId", () => {
    it("builds a namespaced owner-scoped id", () => {
        expect(buildRoomId({ ownerId: "user1", boardId: "weekly" }))
            .toBe("nutree:board:user1:weekly");
    });

    it("throws rather than emitting an id with an invalid segment", () => {
        expect(() => buildRoomId({ ownerId: "bad:id", boardId: "weekly" })).toThrow();
        expect(() => buildRoomId({ ownerId: "user1", boardId: "" })).toThrow();
        expect(() => buildRoomId({ ownerId: "user1", boardId: "-weekly" })).toThrow();
    });
});

describe("parseRoomId", () => {
    it("round-trips with buildRoomId", () => {
        const ref = { ownerId: "user1", boardId: "weekly" };
        expect(parseRoomId(buildRoomId(ref))).toEqual(ref);
    });

    it("returns null for the old two-part shape", () => {
        expect(parseRoomId("nutree:board:weekly-planning")).toBeNull();
    });

    it("returns null for the liveblocks example room", () => {
        expect(parseRoomId("liveblocks:examples:nextjs-tiptap-advanced")).toBeNull();
    });

    it("returns null for a foreign namespace", () => {
        expect(parseRoomId("other:board:user1:weekly")).toBeNull();
    });

    it("returns null when there are too many parts", () => {
        expect(parseRoomId("nutree:board:user1:weekly:extra")).toBeNull();
    });

    it("returns null for empty segments", () => {
        expect(parseRoomId("nutree:board::weekly")).toBeNull();
        expect(parseRoomId("nutree:board:user1:")).toBeNull();
    });
});

// ─── roomPrefixForOwner ────────────────────────────────────────────────────

describe("roomPrefixForOwner", () => {
    it("returns the owner namespace without a trailing separator", () => {
        expect(roomPrefixForOwner("user1")).toBe("nutree:board:user1");
    });

    it("throws on an invalid owner id", () => {
        expect(() => roomPrefixForOwner("bad:id")).toThrow();
    });
});

// ─── slugifyBoardTitle ─────────────────────────────────────────────────────

describe("slugifyBoardTitle", () => {
    it("strips accents and collapses whitespace", () => {
        expect(slugifyBoardTitle("Wöchentliche Planung")).toBe("wochentliche-planung");
        expect(slugifyBoardTitle("  Weekly   Planning  ")).toBe("weekly-planning");
    });

    it("trims leading and trailing dashes so the result stays a valid segment", () => {
        expect(slugifyBoardTitle("– Einkauf –")).toBe("einkauf");
        expect(isValidRoomSegment(slugifyBoardTitle("– Einkauf –"))).toBe(true);
    });

    it("caps the slug at 64 characters", () => {
        expect(slugifyBoardTitle("a".repeat(80))).toHaveLength(64);
    });

    it("returns an empty string for punctuation-only titles, which callers must reject", () => {
        expect(slugifyBoardTitle("!!!")).toBe("");
        expect(isValidRoomSegment(slugifyBoardTitle("!!!"))).toBe(false);
    });
});
