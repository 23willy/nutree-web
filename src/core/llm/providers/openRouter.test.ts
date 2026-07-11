import { afterEach, describe, expect, it, vi } from "vitest";
import { callOpenRouter, OpenRouterProvider, OPENROUTER_MODELS } from "./openRouter";
import { LLMRequestError } from "@/core/llm/types/llm";

// Real response shape of GET /api/v1/key — OpenRouter answers in snake_case.
const VALID_KEY_RESPONSE = {
    data: {
        label: "sk-or-v1-abc...123",
        limit: null,
        usage: 0,
        is_free_tier: true,
    },
};

function mockFetchOnce(status: number, body: unknown) {
    const fetchMock = vi.fn().mockResolvedValue({
        ok: status >= 200 && status < 300,
        status,
        json: async () => body,
    });
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
}

afterEach(() => {
    vi.unstubAllGlobals();
});

describe("callOpenRouter", () => {
    it("builds the URL without a double slash", async () => {
        const fetchMock = mockFetchOnce(200, VALID_KEY_RESPONSE);
        await callOpenRouter("key", "sk-or-v1-test");
        expect(fetchMock).toHaveBeenCalledWith(
            "https://openrouter.ai/api/v1/key",
            expect.anything()
        );
    });

    it("throws an LLMRequestError carrying the HTTP status on failure", async () => {
        mockFetchOnce(401, { error: { message: "No auth credentials found" } });
        await expect(callOpenRouter("key", "bad-key")).rejects.toMatchObject({
            name: "LLMRequestError",
            status: 401,
            message: "No auth credentials found",
        });
    });
});

describe("OpenRouterProvider.validateApiKey", () => {
    it("accepts the real snake_case key response", async () => {
        mockFetchOnce(200, VALID_KEY_RESPONSE);
        await expect(new OpenRouterProvider("k").validateApiKey("k")).resolves.toBe(true);
    });

    it("rejects a response that is not a key object", async () => {
        mockFetchOnce(200, { data: { something: "else" } });
        await expect(new OpenRouterProvider("k").validateApiKey("k")).resolves.toBe(false);
    });

    it("returns false for an unauthorized key", async () => {
        mockFetchOnce(401, { error: { message: "Invalid key" } });
        await expect(new OpenRouterProvider("k").validateApiKey("k")).resolves.toBe(false);
    });

    it("rethrows rate-limit errors so callers can distinguish quota from invalid", async () => {
        mockFetchOnce(429, { error: { message: "Too many requests" } });
        await expect(new OpenRouterProvider("k").validateApiKey("k")).rejects.toBeInstanceOf(LLMRequestError);
    });
});

describe("OpenRouterProvider.sendChat", () => {
    it("sends system prompt first, maps roles, and parses the reply", async () => {
        const fetchMock = mockFetchOnce(200, {
            choices: [{ message: { content: "Here is a recipe." } }],
        });

        const provider = new OpenRouterProvider("k", OPENROUTER_MODELS[0]);
        const response = await provider.sendChat({
            systemPrompt: "You are a nutrition assistant.",
            messages: [
                { role: "user", content: "Suggest dinner" },
                { role: "assistant", content: "How about pasta?" },
                { role: "user", content: "Something lighter" },
            ],
        });

        expect(response.text).toBe("Here is a recipe.");
        expect(response.modelId).toBe(OPENROUTER_MODELS[0].id);

        const requestBody = JSON.parse(fetchMock.mock.calls[0][1].body);
        expect(requestBody.model).toBe(OPENROUTER_MODELS[0].id);
        expect(requestBody.messages).toEqual([
            { role: "system", content: "You are a nutrition assistant." },
            { role: "user", content: "Suggest dinner" },
            { role: "assistant", content: "How about pasta?" },
            { role: "user", content: "Something lighter" },
        ]);
    });

    it("omits the system message when no system prompt is given", async () => {
        const fetchMock = mockFetchOnce(200, {
            choices: [{ message: { content: "ok" } }],
        });

        await new OpenRouterProvider("k").sendChat({
            messages: [{ role: "user", content: "hi" }],
        });

        const requestBody = JSON.parse(fetchMock.mock.calls[0][1].body);
        expect(requestBody.messages).toEqual([{ role: "user", content: "hi" }]);
    });
});