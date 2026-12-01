import { describe, it, expect } from "vitest";
import { buildIngredientNodes } from "./buildIngredientNodes";
import type { ParsedRecipe } from "@/features/recipe/types/recipeExport";

const RECIPE: ParsedRecipe = {
  recipeTitle: "Pasta Carbonara",
  ingredients: [
    { name: "Pasta", amount: "200", unit: "g" },
    { name: "Eggs", amount: "3", unit: "pcs" },
    { name: "Pancetta", amount: "100", unit: "g", extra: "diced" },
  ],
};

describe("buildIngredientNodes", () => {
  it("returns exactly two nodes — a heading and a taskList", () => {
    const nodes = buildIngredientNodes(RECIPE);
    expect(nodes).toHaveLength(2);
    expect(nodes[0].type).toBe("heading");
    expect(nodes[1].type).toBe("taskList");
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

    it("each item is type taskItem with checked: false wrapping a paragraph", () => {
      const [, list] = buildIngredientNodes(RECIPE);
      for (const item of list.content ?? []) {
        expect(item.type).toBe("taskItem");
        expect(item.attrs?.checked).toBe(false);
        expect(item.content?.[0].type).toBe("paragraph");
      }
    });

    it("formats ingredient as 'name — amount unit'", () => {
      const [, list] = buildIngredientNodes(RECIPE);
      const text = list.content?.[0].content?.[0].content?.[0].text;
      expect(text).toBe("Pasta — 200 g");
    });

    it("appends (extra) after the quantity when present", () => {
      const [, list] = buildIngredientNodes(RECIPE);
      const text = list.content?.[2].content?.[0].content?.[0].text;
      expect(text).toBe("Pancetta — 100 g (diced)");
    });

    it("omits parentheses when extra is absent", () => {
      const [, list] = buildIngredientNodes(RECIPE);
      const text = list.content?.[1].content?.[0].content?.[0].text;
      expect(text).toBe("Eggs — 3 pcs");
      expect(text).not.toContain("(");
    });

    it("handles 'to taste' unit — shows 'Salt — to taste'", () => {
      const recipe: ParsedRecipe = {
        recipeTitle: "Test",
        ingredients: [{ name: "Salt", amount: "", unit: "to taste" }],
      };
      const [, list] = buildIngredientNodes(recipe);
      const text = list.content?.[0].content?.[0].content?.[0].text;
      expect(text).toBe("Salt — to taste");
    });

    it("shows just the name when both amount and unit are empty", () => {
      const recipe: ParsedRecipe = {
        recipeTitle: "Test",
        ingredients: [{ name: "Olive oil", amount: "", unit: "" }],
      };
      const [, list] = buildIngredientNodes(recipe);
      const text = list.content?.[0].content?.[0].content?.[0].text;
      expect(text).toBe("Olive oil");
    });
  });
});