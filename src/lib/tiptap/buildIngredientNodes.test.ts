import { describe, it, expect } from "vitest";
import { buildIngredientNodes } from "./buildIngredientNodes";
import type { ParsedRecipe } from "@/lib/recipeExport";

const RECIPE: ParsedRecipe = {
  recipeTitle: "Pasta Carbonara",
  ingredients: [
    { name: "Pasta", amount: "200", unit: "g" },
    { name: "Eggs", amount: "3", unit: "pcs" },
    { name: "Pancetta", amount: "100", unit: "g", extra: "diced" },
  ],
};

describe("buildIngredientNodes", () => {
  it("returns exactly two nodes — a heading and a bulletList", () => {
    const nodes = buildIngredientNodes(RECIPE);
    expect(nodes).toHaveLength(2);
    expect(nodes[0].type).toBe("heading");
    expect(nodes[1].type).toBe("bulletList");
  });

  describe("heading node", () => {
    it("is level 3", () => {
      const [heading] = buildIngredientNodes(RECIPE);
      expect(heading.attrs?.level).toBe(3);
    });

    it("contains the recipe title as text", () => {
      const [heading] = buildIngredientNodes(RECIPE);
      expect(heading.content?.[0].text).toBe("Pasta Carbonara");
    });
  });

  describe("bulletList node", () => {
    it("has one listItem per ingredient", () => {
      const [, list] = buildIngredientNodes(RECIPE);
      expect(list.content).toHaveLength(RECIPE.ingredients.length);
    });

    it("each listItem is type listItem wrapping a paragraph", () => {
      const [, list] = buildIngredientNodes(RECIPE);
      for (const item of list.content ?? []) {
        expect(item.type).toBe("listItem");
        expect(item.content?.[0].type).toBe("paragraph");
      }
    });

    it("formats ingredient as 'amount unit name'", () => {
      const [, list] = buildIngredientNodes(RECIPE);
      const text = list.content?.[0].content?.[0].content?.[0].text;
      expect(text).toBe("200 g Pasta");
    });

    it("appends (extra) when the extra field is present", () => {
      const [, list] = buildIngredientNodes(RECIPE);
      const text = list.content?.[2].content?.[0].content?.[0].text;
      expect(text).toBe("100 g Pancetta (diced)");
    });

    it("omits parentheses when extra is absent", () => {
      const [, list] = buildIngredientNodes(RECIPE);
      const text = list.content?.[1].content?.[0].content?.[0].text;
      expect(text).toBe("3 pcs Eggs");
      expect(text).not.toContain("(");
    });

    it("handles empty amount without a leading space", () => {
      const recipe: ParsedRecipe = {
        recipeTitle: "Test",
        ingredients: [{ name: "Salt", amount: "", unit: "to taste" }],
      };
      const [, list] = buildIngredientNodes(recipe);
      const text = list.content?.[0].content?.[0].content?.[0].text;
      expect(text).not.toMatch(/^\s/);
      expect(text).toContain("Salt");
    });
  });
});