import {z} from "zod";

export const REPLY_PARTS = ["recipe", "suggestions"] as const;
export const UNITS = ["g", "kg", "ml", "l", "tsp", "tbsp", "piece", "clove", "slice", "pinch", "can", "bunch"] as const;

export type ReplyPart = (typeof REPLY_PARTS)[number];
export type ChatIngredient = z.infer<typeof ingredientSchema>;
export type ChatRecipe = z.infer<typeof recipeSchema>;
export type ChatNutrition = z.infer<typeof nutritionSchema>;
export type ChatSuggestion = z.infer<typeof suggestionSchema>;

export const ingredientSchema = z.object({
    name: z.string(),
    amount: z.number().nullable().describe("Always a number, also for salt and spices, for example 2 g."),
    unit: z.enum(UNITS),
    extra: z.string().optional()
});

export const nutritionSchema = z.object({
    kcal: z.number(),
    protein: z.number().describe("Grams."),
    carbs: z.number().describe("Grams."),
    fat: z.number().describe("Grams.")
});

export const recipeSchema = z.object({
    name: z.string(),
    servings: z.number().int().min(1),
    ingredients: z.array(ingredientSchema),
    steps: z.array(z.string()).optional(),
    minutes: z.number().int().min(1).optional().describe("Total time in minutes."),
    nutrition: nutritionSchema.optional().describe("Estimated per serving.")
});

export const suggestionSchema = z.object({
    name: z.string(),
    reason: z.string(),
    missing: z.array(ingredientSchema)
});

export const replySchema = z.object({
    text: z.string().describe("The answer as markdown, with a line break (\\n) between paragraphs and between list items."),
    recipe: recipeSchema.optional().describe("Fill whenever the text contains a recipe."),
    suggestions: z.array(suggestionSchema).optional(),
})

export type Reply = z.infer<typeof replySchema>;