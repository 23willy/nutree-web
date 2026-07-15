import type { RecipeSuggestion } from "@/core/recipes/types/recipeSuggestion";

const BLOCK_RE = /```suggestions-json\s*([\s\S]*?)```/;

export function parseSuggestionsResponse(text: string): RecipeSuggestion[] | null {
    const match = BLOCK_RE.exec(text);
    if (!match) return null;

    try {
        const parsed: unknown = JSON.parse(match[1].trim());
        if (!isValid(parsed)) return null;
        return (parsed as { suggestions: RecipeSuggestion[] }).suggestions;
    } catch {
        return null;
    }
}

function isValid(value: unknown): boolean {
    if (typeof value !== "object" || value === null) return false;
    const v = value as Record<string, unknown>;
    if (!Array.isArray(v.suggestions)) return false;
    return v.suggestions.every(
        (s) =>
            typeof s === "object" &&
            s !== null &&
            typeof (s as Record<string, unknown>).name === "string" &&
            typeof (s as Record<string, unknown>).why === "string" &&
            Array.isArray((s as Record<string, unknown>).missing)
    );
}