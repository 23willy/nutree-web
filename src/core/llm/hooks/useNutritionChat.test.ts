import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { isModelUnavailable, markModelUnavailable } from "./useNutritionChat";
import { PROVIDER_MODELS } from "@/core/llm/models";
import type { LLMProvider } from "@/core/llm/types/providers";

// Covers the model-availability helpers exported from the hook — a 429 blocks a
// model for an hour via a cookie, and the picker greys it out on that basis.

// Tests run in the node environment, so `document` has to be supplied. The stub
// keeps a jar and, like a browser, drops the attributes on read-back — `writes`
// keeps the raw strings so the max-age can still be asserted.
let writes: string[] = [];

function stubCookieJar() {
    const jar = new Map<string, string>();
    writes = [];

    Object.defineProperty(globalThis, "document", {
        configurable: true,
        value: {
            get cookie() {
                return [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
            },
            set cookie(raw: string) {
                writes.push(raw);
                const [pair] = raw.split(";");
                const separator = pair.indexOf("=");
                jar.set(pair.slice(0, separator).trim(), pair.slice(separator + 1));
            },
        },
    });

    return jar;
}

beforeEach(() => {
    stubCookieJar();
});

afterEach(() => {
    Reflect.deleteProperty(globalThis, "document");
});

// ─── marking and reading ───────────────────────────────────────────────────

describe("model availability", () => {
    it("reports an untouched model as available", () => {
        expect(isModelUnavailable("gemini-2.5-flash")).toBe(false);
    });

    it("reports a model as unavailable once it is marked", () => {
        markModelUnavailable("gemini-2.5-flash");
        expect(isModelUnavailable("gemini-2.5-flash")).toBe(true);
    });

    it("blocks only the model that was marked", () => {
        markModelUnavailable("gemini-2.5-flash");
        expect(isModelUnavailable("gemini-2.5-pro")).toBe(false);
    });

    it("handles ids containing slashes and colons", () => {
        // OpenRouter ids look like "google/gemma-4-31b-it:free" — the raw id would
        // not be a valid cookie name, so it is sanitized before being written.
        markModelUnavailable("google/gemma-4-31b-it:free");

        expect(isModelUnavailable("google/gemma-4-31b-it:free")).toBe(true);
        expect(isModelUnavailable("anthropic/claude-sonnet-5")).toBe(false);
    });

    it("writes the cookie with a one hour max-age", () => {
        markModelUnavailable("gemini-2.5-flash");
        expect(writes[0]).toContain("max-age=3600");
    });
});

// ─── key collisions ────────────────────────────────────────────────────────

describe("model availability — cookie keys", () => {
    it("gives every registered model a distinct cookie key", () => {
        // Sanitizing to `_` means two ids differing only in punctuation would share
        // a key, and blocking one would silently block the other.
        const ids = (Object.keys(PROVIDER_MODELS) as LLMProvider[])
            .flatMap((provider) => PROVIDER_MODELS[provider].map((m) => m.id));

        for (const id of ids) {
            markModelUnavailable(id);
        }

        const blocked = ids.filter((id) => isModelUnavailable(id));
        expect(blocked).toHaveLength(ids.length);
        expect(document.cookie.split(";")).toHaveLength(ids.length);
    });
});