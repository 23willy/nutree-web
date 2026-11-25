import { describe, it, expect } from "vitest";
import { interpolate } from "@/locales/registry";
import { valueAt } from "./useTranslation";

// ─── valueAt ────────────────────────────────────────────────────────────────

describe("valueAt", () => {
    const messages = { appearance: { language: { title: "Language" } } };

    it("resolves a dotted path", () => {
        expect(valueAt(messages, "appearance.language.title")).toBe("Language");
    });

    it("returns undefined for a path that runs off the object", () => {
        expect(valueAt(messages, "appearance.language.missing")).toBeUndefined();
        expect(valueAt(messages, "nope.nope")).toBeUndefined();
    });

    it("returns undefined when a path segment hits a non-object value", () => {
        expect(valueAt(messages, "appearance.language.title.extra")).toBeUndefined();
    });
});

// ─── interpolate ────────────────────────────────────────────────────────────

describe("interpolate", () => {
    it("substitutes named placeholders", () => {
        expect(interpolate("Step {current} of {total}", { current: 2, total: 5 }))
            .toBe("Step 2 of 5");
    });

    it("leaves an unmatched placeholder visible", () => {
        expect(interpolate("Step {current} of {total}", { current: 2 }))
            .toBe("Step 2 of {total}");
    });

    it("returns the template untouched when no vars are given", () => {
        expect(interpolate("Step {current} of {total}")).toBe("Step {current} of {total}");
    });

    it("accepts numeric and string values interchangeably", () => {
        expect(interpolate("{board}", { board: "My Board" })).toBe("My Board");
        expect(interpolate("{days}", { days: 3 })).toBe("3");
    });
});
