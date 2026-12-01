import { describe, it, expect } from "vitest";
import { normalizeDisplayName } from "./normalizeDisplayName";

describe("normalizeDisplayName", () => {
    it("keeps an already clean name untouched", () => {
        expect(normalizeDisplayName("Jonah Brüning")).toBe("Jonah Brüning");
    });

    it("trims surrounding whitespace", () => {
        expect(normalizeDisplayName("  Willem  ")).toBe("Willem");
    });

    it("folds a newline into a single space instead of joining the words", () => {
        expect(normalizeDisplayName("John\nSmith")).toBe("John Smith");
    });

    it("folds runs of exotic whitespace into one space", () => {
        expect(normalizeDisplayName("Willem\u00A0\u00A0\u3000\tKunze")).toBe("Willem Kunze");
    });

    it("strips a zero-width space to nothing", () => {
        expect(normalizeDisplayName("\u200B")).toBe("");
    });

    it("strips the right-to-left override", () => {
        expect(normalizeDisplayName("\u202Egnp.exe")).toBe("gnp.exe");
    });

    it("strips soft hyphens and bidi marks", () => {
        expect(normalizeDisplayName("Wil\u00ADlem\u200E")).toBe("Willem");
    });

    it("strips control characters", () => {
        expect(normalizeDisplayName("Will\u0000em")).toBe("Willem");
    });

    it("strips lone surrogates", () => {
        expect(normalizeDisplayName("Will\uD800em")).toBe("Willem");
    });

    it("leaves no double space where an invisible sat between two spaces", () => {
        expect(normalizeDisplayName("Willem \u200B Kunze")).toBe("Willem Kunze");
    });
});
