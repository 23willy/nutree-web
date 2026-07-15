import { describe, it, expect } from "vitest";
import { parseSuggestionsResponse } from "./parseSuggestionsResponse";

const VALID_BLOCK = `\`\`\`suggestions-json
{"suggestions":[{"name":"Fried Rice","why":"Uses cooked rice and eggs before they go bad","missing":[]},{"name":"Omelette","why":"Quick and uses up the eggs","missing":["cheese"]}]}
\`\`\``;

describe("parseSuggestionsResponse", () => {
  it("returns suggestions from a valid block", () => {
    const result = parseSuggestionsResponse(VALID_BLOCK);
    expect(result).toHaveLength(2);
    expect(result?.[0].name).toBe("Fried Rice");
    expect(result?.[1].name).toBe("Omelette");
  });

  it("returns null when no block is present", () => {
    expect(parseSuggestionsResponse("Here are some ideas for dinner...")).toBeNull();
  });

  it("returns null for malformed JSON in the block", () => {
    const bad = "```suggestions-json\n{broken json\n```";
    expect(parseSuggestionsResponse(bad)).toBeNull();
  });

  it("returns null when suggestions key is missing", () => {
    const bad = "```suggestions-json\n{\"recipes\":[]}\n```";
    expect(parseSuggestionsResponse(bad)).toBeNull();
  });

  it("returns null when a suggestion is missing required fields", () => {
    const bad = `\`\`\`suggestions-json\n{"suggestions":[{"name":"Fried Rice"}]}\n\`\`\``;
    expect(parseSuggestionsResponse(bad)).toBeNull();
  });

  it("handles empty missing array", () => {
    const result = parseSuggestionsResponse(VALID_BLOCK);
    expect(result?.[0].missing).toEqual([]);
  });

  it("preserves missing items", () => {
    const result = parseSuggestionsResponse(VALID_BLOCK);
    expect(result?.[1].missing).toEqual(["cheese"]);
  });
});