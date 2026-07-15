import type { ParsedRecipe } from "@/core/recipes/types/recipeExport";

const BLOCK_RE = /```ingredients-json\s*([\s\S]*?)```/;

export interface ParsedResponse {
    prose: string;
    recipe: ParsedRecipe | null;
}

export function parseRecipeResponse(text: string): ParsedResponse {
    const match = BLOCK_RE.exec(text);

    if (!match) {
        return { prose: text, recipe: null };
    }

    const prose = text.slice(0, match.index).trimEnd();

    let recipe: ParsedRecipe | null = null;
    try {
        const parsed: unknown = JSON.parse(match[1].trim());
        if (isValidParsedRecipe(parsed)) {
            recipe = parsed;
        }
    } catch {
        console.error("[!] Failed to parse ingredients JSON");
        // Malformed JSON from the model — treat as plain text
    }

    return { prose: recipe ? prose : text, recipe };
}

function isValidParsedRecipe(value: unknown): value is ParsedRecipe {
    if (typeof value !== "object" || value === null) return false;
    const v = value as Record<string, unknown>;
    if (typeof v.recipeTitle !== "string") return false;
    if (!Array.isArray(v.ingredients)) return false;
    return v.ingredients.every(
        (i) =>
            typeof i === "object" &&
            i !== null &&
            typeof (i as Record<string, unknown>).name === "string" &&
            typeof (i as Record<string, unknown>).amount === "string" &&
            typeof (i as Record<string, unknown>).unit === "string"
    );
}