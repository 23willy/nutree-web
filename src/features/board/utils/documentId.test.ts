import { describe, it, expect } from "vitest";
import { buildDocumentId, isValidBoardId } from "./documentId";

// Document ids name the liveblocks room a permission is attached to: a board id that slips past
// validation could address a different board, so the reject cases matter more than the accepts.

// ─── isValidBoardId ────────────────────────────────────────────────────

describe("isValidBoardId", () => {
    it("accepts appwrite-style ids", () => {
        expect(isValidBoardId("68a1f2c3d4e5f6a7b8c9")).toBe(true);
        expect(isValidBoardId("a_b-1")).toBe(true);
        expect(isValidBoardId("a")).toBe(true);
    });

    it("rejects an empty segment", () => {
        expect(isValidBoardId("")).toBe(false);
    });

    it("rejects a non-alphanumeric first character", () => {
        expect(isValidBoardId("-leading")).toBe(false);
        expect(isValidBoardId("_leading")).toBe(false);
        expect(isValidBoardId("----")).toBe(false);
    });

    it("rejects separators that would forge a document id", () => {
        expect(isValidBoardId("has:colon")).toBe(false);
        expect(isValidBoardId("has space")).toBe(false);
        expect(isValidBoardId("has/slash")).toBe(false);
        expect(isValidBoardId("wild*card")).toBe(false);
    });

    it("caps the segment at 64 characters", () => {
        expect(isValidBoardId("a".repeat(64))).toBe(true);
        expect(isValidBoardId("a".repeat(65))).toBe(false);
    });
});

// ─── buildDocumentId ───────────────────────────────────────────────────────────

describe("buildDocumentId", () => {
    it("builds a namespaced board id", () => {
        expect(buildDocumentId("68a1f2c3d4e5f6a7b8c9")).toBe("nutree:board:68a1f2c3d4e5f6a7b8c9");
    });

    it("throws rather than emitting an id with an invalid segment", () => {
        expect(() => buildDocumentId("bad:id")).toThrow();
        expect(() => buildDocumentId("")).toThrow();
        expect(() => buildDocumentId("-board")).toThrow();
    });
});
