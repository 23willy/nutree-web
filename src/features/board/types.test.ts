import { describe, it, expect } from "vitest";
import { ROLE_RANK, type BoardRole } from "./types";

// ─── ROLE_RANK ─────────────────────────────────────────────────────────────

describe("ROLE_RANK", () => {
    it("orders viewer below editor below owner", () => {
        expect(ROLE_RANK.viewer).toBeLessThan(ROLE_RANK.editor);
        expect(ROLE_RANK.editor).toBeLessThan(ROLE_RANK.owner);
    });

    it("covers every role exactly once", () => {
        const roles: BoardRole[] = ["owner", "editor", "viewer"];
        expect(Object.keys(ROLE_RANK).sort()).toEqual([...roles].sort());
        expect(new Set(Object.values(ROLE_RANK)).size).toBe(roles.length);
    });
});
