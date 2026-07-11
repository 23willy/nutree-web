import { describe, expect, it } from "vitest";
import { getDefaultModelId, getModel, getProviderForModel, PROVIDER_MODELS } from "./models";
import { GEMINI_MODELS } from "./providers/gemini";
import { OPENROUTER_MODELS } from "./providers/openRouter";

describe("getProviderForModel", () => {
    it("resolves Gemini model ids", () => {
        expect(getProviderForModel(GEMINI_MODELS[0].id)).toBe("googleGemini");
    });

    it("resolves OpenRouter model ids", () => {
        expect(getProviderForModel(OPENROUTER_MODELS[0].id)).toBe("openRouter");
    });

    it("returns null for unknown ids", () => {
        expect(getProviderForModel("gpt-99-ultra")).toBeNull();
    });
});

describe("getModel", () => {
    it("finds a model within its provider", () => {
        expect(getModel("openRouter", OPENROUTER_MODELS[1].id)).toEqual(OPENROUTER_MODELS[1]);
    });

    it("returns null when the id belongs to another provider", () => {
        expect(getModel("googleGemini", OPENROUTER_MODELS[0].id)).toBeNull();
    });
});

describe("getDefaultModelId", () => {
    const geminiRecommended = GEMINI_MODELS.find((m) => m.recommended)!.id;
    const openRouterRecommended = OPENROUTER_MODELS.find((m) => m.recommended)!.id;

    it("returns null when no keys are stored", () => {
        expect(getDefaultModelId({})).toBeNull();
    });

    it("picks the recommended Gemini model when only a Gemini key exists", () => {
        expect(getDefaultModelId({ googleGemini: "AIza..." })).toBe(geminiRecommended);
    });

    it("picks the recommended OpenRouter model when only an OpenRouter key exists", () => {
        expect(getDefaultModelId({ openRouter: "sk-or-v1-..." })).toBe(openRouterRecommended);
    });

    it("prefers the registry's first provider when both keys exist", () => {
        const first = Object.keys(PROVIDER_MODELS)[0];
        const expected = first === "googleGemini" ? geminiRecommended : openRouterRecommended;
        expect(getDefaultModelId({ googleGemini: "a", openRouter: "b" })).toBe(expected);
    });
});