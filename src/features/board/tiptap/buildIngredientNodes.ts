import type { JSONContent } from "@tiptap/core";
import type { ParsedRecipe, ExportIngredient } from "@/features/recipe/types/recipeExport";

function formatIngredient(ing: ExportIngredient): string {
  const quantity = [ing.amount, ing.unit].filter(Boolean).join(" ");
  if (!quantity) return ing.name;
  const right = ing.extra ? `${quantity} (${ing.extra})` : quantity;
  return `${ing.name} — ${right}`;
}

export function buildIngredientNodes(recipe: ParsedRecipe): JSONContent[] {
  return [
    {
      type: "heading",
      attrs: { level: 3 },
      content: [{ type: "text", text: recipe.recipeTitle }],
    },
    {
      type: "taskList",
      content: recipe.ingredients.map((ing) => ({
        type: "taskItem",
        attrs: { checked: false },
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