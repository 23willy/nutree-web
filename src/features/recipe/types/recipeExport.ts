export interface ExportIngredient {
    name: string;
    amount: string;
    unit: string;
    extra?: string;
}

export interface ParsedRecipe {
    recipeTitle: string;
    ingredients: ExportIngredient[];
}