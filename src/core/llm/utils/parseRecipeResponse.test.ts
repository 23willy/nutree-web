import { describe, it, expect } from "vitest";
import { parseRecipeResponse } from "./parseRecipeResponse";

const VALID_BLOCK = `\`\`\`ingredients-json
{"recipeTitle":"Pasta","ingredients":[{"name":"Pasta","amount":"200","unit":"g"}]}
\`\`\``;

describe("parseRecipeResponse", () => {
  describe("when no ingredients-json block is present", () => {
    it("returns the full text as prose", () => {
      const text = "Here is a nice recipe for you.";
      const result = parseRecipeResponse(text);
      expect(result.prose).toBe(text);
      expect(result.recipe).toBeNull();
    });

    it("treats a different fenced block language as plain prose", () => {
      const text = "Some text\n```json\n{}\n```";
      expect(parseRecipeResponse(text).recipe).toBeNull();
    });
  });

  describe("when a valid block is present", () => {
    it("parses the recipe", () => {
      const result = parseRecipeResponse(`Some intro text\n\n${VALID_BLOCK}`);
      expect(result.recipe).not.toBeNull();
      expect(result.recipe?.recipeTitle).toBe("Pasta");
    });

    it("strips the block from prose", () => {
      const result = parseRecipeResponse(`Some intro text\n\n${VALID_BLOCK}`);
      expect(result.prose).toBe("Some intro text");
      expect(result.prose).not.toContain("ingredients-json");
    });

    it("handles block at the very start — prose is empty string", () => {
      const result = parseRecipeResponse(VALID_BLOCK);
      expect(result.prose).toBe("");
      expect(result.recipe?.recipeTitle).toBe("Pasta");
    });

    it("parses all ingredient fields", () => {
      const text = `\`\`\`ingredients-json
{"recipeTitle":"Bowl","ingredients":[{"name":"Rice","amount":"150","unit":"g","extra":"cooked"}]}
\`\`\``;
      const result = parseRecipeResponse(text);
      expect(result.recipe?.ingredients[0]).toMatchObject({
        name: "Rice",
        amount: "150",
        unit: "g",
        extra: "cooked",
      });
    });
  });

  describe("when the block contains invalid JSON", () => {
    it("returns recipe: null and keeps full text as prose", () => {
      const text = "Intro\n```ingredients-json\n{broken json\n```";
      const result = parseRecipeResponse(text);
      expect(result.recipe).toBeNull();
      expect(result.prose).toBe(text);
    });
  });

  describe("when the JSON is valid but the shape is wrong", () => {
    it("returns null when recipeTitle is missing", () => {
      const text = `\`\`\`ingredients-json\n{"ingredients":[]}\n\`\`\``;
      expect(parseRecipeResponse(text).recipe).toBeNull();
    });

    it("returns null when ingredients is not an array", () => {
      const text = `\`\`\`ingredients-json\n{"recipeTitle":"X","ingredients":null}\n\`\`\``;
      expect(parseRecipeResponse(text).recipe).toBeNull();
    });

    it("returns null when an ingredient is missing name", () => {
      const text = `\`\`\`ingredients-json\n{"recipeTitle":"X","ingredients":[{"amount":"1","unit":"g"}]}\n\`\`\``;
      expect(parseRecipeResponse(text).recipe).toBeNull();
    });

    it("returns null when an ingredient is missing amount", () => {
      const text = `\`\`\`ingredients-json\n{"recipeTitle":"X","ingredients":[{"name":"Salt","unit":"g"}]}\n\`\`\``;
      expect(parseRecipeResponse(text).recipe).toBeNull();
    });
  });
});