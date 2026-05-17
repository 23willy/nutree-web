export interface ExportIngredient {
    name: string;
    amount: string;
    unit: string;
}

export interface ParsedRecipe {
    recipeTitle: string;
    ingredients: ExportIngredient[];
}