import { describe, it, expect } from "vitest";
import { permissionsForRole } from "./access";

// The role → permission map is what liveblocks enforces on the socket: a viewer that
// receives a write scope can type into someone else's board, so the viewer cases matter most.

// ─── permissionsForRole ────────────────────────────────────────────────────

describe("permissionsForRole", () => {
    it("grants write to the owner", () => {
        expect(permissionsForRole("owner")).toEqual(["*:write"]);
    });

    it("grants write to an editor", () => {
        expect(permissionsForRole("editor")).toEqual(["*:write"]);
    });

    it("grants read only to a viewer", () => {
        expect(permissionsForRole("viewer")).toEqual(["*:read"]);
    });

    it("never hands a viewer any write scope", () => {
        expect(permissionsForRole("viewer").some((p) => p.endsWith(":write"))).toBe(false);
    });

    it("returns a fresh array so a caller cannot mutate another call's grant", () => {
        const grant = permissionsForRole("editor");
        grant.push("*:read");
        expect(permissionsForRole("editor")).toEqual(["*:write"]);
    });
});