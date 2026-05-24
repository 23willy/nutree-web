import type { JSONContent } from "@tiptap/core";
import type { ParsedRecipe, ExportIngredient } from "@/lib/recipeExport";

function formatIngredient(ing: ExportIngredient): string {
  const base = [ing.amount, ing.unit, ing.name].filter(Boolean).join(" ");
  return ing.extra ? `${base} (${ing.extra})` : base;
}

export function buildIngredientNodes(recipe: ParsedRecipe): JSONContent[] {
  return [
    {
      type: "heading",
      attrs: { level: 3 },
      content: [{ type: "text", text: recipe.recipeTitle }],
    },
    {
      type: "bulletList",
      content: recipe.ingredients.map((ing) => ({
        type: "listItem",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: formatIngredient(ing) }],
          },
        ],
      })),
    },
  ];
}