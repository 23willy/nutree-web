import { describe, it, expect } from "vitest";
import { deepMerge } from "./deepMerge";

// ─── deepMerge ─────────────────────────────────────────────────────────────

describe("deepMerge", () => {
    it("falls back to the base value for a nested key missing from override", () => {
        const base = { onboarding: { step5LLM: { title: "Add API key", description: "..." } } };
        const override = { onboarding: { step5LLM: { title: "API-Key hinzufügen" } } };

        expect(deepMerge(base, override)).toEqual({
            onboarding: { step5LLM: { title: "API-Key hinzufügen", description: "..." } },
        });
    });

    it("leaves sibling keys untouched when only one nested key is overridden", () => {
        const base = { a: { x: 1, y: 2 }, b: { z: 3 } };
        const override = { a: { x: 99 } };

        expect(deepMerge(base, override)).toEqual({ a: { x: 99, y: 2 }, b: { z: 3 } });
    });

    it("overrides arrays wholesale rather than merging them", () => {
        const base = { tags: ["a", "b", "c"] };
        const override = { tags: ["z"] };

        expect(deepMerge(base, override)).toEqual({ tags: ["z"] });
    });

    it("overrides primitives wholesale", () => {
        const base = { count: 1, label: "old" };
        const override = { count: 2 };

        expect(deepMerge(base, override)).toEqual({ count: 2, label: "old" });
    });

    it("adds keys present only in override", () => {
        const base = { a: 1 };
        const override = { b: 2 };

        expect(deepMerge(base, override)).toEqual({ a: 1, b: 2 });
    });

    it("returns the base unchanged when override is empty", () => {
        const base = { a: { b: 1 } };
        expect(deepMerge(base, {})).toEqual(base);
    });
});