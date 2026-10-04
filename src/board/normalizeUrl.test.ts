import { describe, it, expect } from "vitest";
import { normalizeUrl } from "./normalizeUrl";

// Links and image sources are typed by collaborators and rendered for everyone on the board,
// so anything that isn't a plain web or mail address must come back as null.

// ─── normalizeUrl ──────────────────────────────────────────────────────────

describe("normalizeUrl", () => {
    it("adds https:// when no scheme is given", () => {
        expect(normalizeUrl("example.com/recipe")).toBe("https://example.com/recipe");
        expect(normalizeUrl("localhost:3000")).toBeNull();
        expect(normalizeUrl("//example.com")).toBe("https://example.com/");
    });

    it("keeps http, https and mailto", () => {
        expect(normalizeUrl("  http://example.com  ")).toBe("http://example.com/");
        expect(normalizeUrl("https://example.com/a?b=1")).toBe("https://example.com/a?b=1");
        expect(normalizeUrl("mailto:chef@example.com")).toBe("mailto:chef@example.com");
    });

    it("returns null for empty input", () => {
        expect(normalizeUrl("")).toBeNull();
        expect(normalizeUrl("   ")).toBeNull();
    });

    it("returns null for script and other non-web schemes", () => {
        expect(normalizeUrl("javascript:alert(1)")).toBeNull();
        expect(normalizeUrl("JavaScript://%0aalert(1)")).toBeNull();
        expect(normalizeUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
        expect(normalizeUrl("ftp://example.com")).toBeNull();
    });

    it("returns null without a real domain", () => {
        expect(normalizeUrl("recipe")).toBeNull();
        expect(normalizeUrl("example.")).toBeNull();
        expect(normalizeUrl(".com")).toBeNull();
        expect(normalizeUrl("example..com")).toBeNull();
        expect(normalizeUrl("1.2")).toBeNull();
        expect(normalizeUrl("recipe/a.b")).toBeNull();
        expect(normalizeUrl("mailto:chef")).toBeNull();
        expect(normalizeUrl("mailto:chef@example")).toBeNull();
    });
});
