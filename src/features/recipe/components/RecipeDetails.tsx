import { useState } from "react";
import { SquarePen, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { TooltipGroup } from "@/components/ui/tooltip";
import { typeClass } from "@/lib/type-scale";
import { fontWeights } from "@/lib/font-weight";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { Recipe } from "@/features/recipe/stores/RecipeStore";
import { ChatIngredient, ChatNutrition } from "@/features/chat/chat.schemas";
import { formatAmount, IngredientList } from "@/features/chat/components/RecipeCard";
import { CopyAction } from "@/features/chat/components/MessageActions";
import { AddToBoardMenu } from "@/features/recipe/components/AddToBoardMenu";
import { IconButton, ServingsStepper, scaledAmount, useRemoveRecipe } from "@/features/chat/components/ChatSidebar";

function scaleIngredients(ingredients: ChatIngredient[], factor: number): ChatIngredient[] {
    return ingredients.map((ingredient) => ({ ...ingredient, amount: scaledAmount(ingredient.amount, factor) }));
}

function RecipeFacts({ recipe, servings }: { recipe: Recipe; servings: number }) {
    const { t } = useTranslation("chat");
    const facts: string[] = [];

    if (recipe.minutes) {
        facts.push(t("recipe.minutes", { count: recipe.minutes }));
    }
    if (recipe.nutrition) {
        facts.push(t("recipe.kcal", { count: Math.round(recipe.nutrition.kcal * servings) }));
    }
    return <span className={cn(typeClass("caption"), "text-muted-foreground")}>{facts.join(" · ")}</span>;
}

type NutritionValueProps = {
    name: string;
    perServing: number;
    servings: number;
    unit: string;
};

function NutritionValue({ name, perServing, servings, unit }: NutritionValueProps) {
    const { t } = useTranslation("chat");
    const total = Math.round(perServing * servings);
    const single = Math.round(perServing) + " " + unit;

    return (
        <span className="flex items-center gap-4">
            <span className="text-muted-foreground">{t("recipe." + name)}</span>
            <span className="tabular-nums">{total}</span>
            <span>{unit}</span>
            {servings > 1 && (
                <span className={cn(typeClass("caption"), "text-muted-foreground tabular-nums")}>{t("recipe.perServing", { amount: single })}</span>
            )}
        </span>
    );
}

// "Energy 520 kcal" cells side by side, label, value and unit 16px apart (the editor field frame then sits 12px from its neighbours); each cell keeps its own width and the row wraps when full,
// so cells never run into each other at any width
// every section (ingredients, steps, nutrition) starts the same way in view and editor: a hairline, 24px, the heading, 12px, the content
export const sectionHeadingClass = "flex items-center gap-2 border-t border-active pt-6 mb-3";

// "· 5" after a section heading, in the caption style next to it
export function SectionCount({ count }: { count: number }) {
    if (count === 0) {
        return null;
    }
    return (
        <span className={cn(typeClass("caption"), "text-muted-foreground")} style={{ fontVariationSettings: fontWeights.normal }}>
            {"· " + count}
        </span>
    );
}

export const nutritionGridClass = cn(typeClass("body"), "not-typeset flex flex-wrap items-center gap-x-8 gap-y-2");

function Nutrition({ nutrition, servings }: { nutrition: ChatNutrition; servings: number }) {
    const { t } = useTranslation("chat");

    return (
        <div className={nutritionGridClass}>
            <NutritionValue name="energy" perServing={nutrition.kcal} servings={servings} unit={t("recipe.kcalUnit")}></NutritionValue>
            <NutritionValue name="protein" perServing={nutrition.protein} servings={servings} unit={t("recipe.gramsUnit")}></NutritionValue>
            <NutritionValue name="carbs" perServing={nutrition.carbs} servings={servings} unit={t("recipe.gramsUnit")}></NutritionValue>
            <NutritionValue name="fat" perServing={nutrition.fat} servings={servings} unit={t("recipe.gramsUnit")}></NutritionValue>
        </div>
    );
}

// returns a function that writes a recipe as plain text at the given servings, the way the copy button copies it
export function useRecipeText() {
    const { t, translations } = useTranslation("chat");

    function ingredientLine(ingredient: ChatIngredient): string {
        const amount = formatAmount(ingredient, translations.units);
        let line = "- " + ingredient.name;

        if (amount) {
            line = "- " + amount + " " + ingredient.name;
        }
        if (ingredient.extra) {
            line = line + ", " + ingredient.extra;
        }
        return line;
    }

    return function recipeText(recipe: Recipe, servings: number): string {
        const ingredients = scaleIngredients(recipe.ingredients, servings / recipe.servings);
        const steps = recipe.steps ?? [];
        const lines = [recipe.name, t("recipe.servings", { count: servings })];

        if (recipe.minutes) {
            lines.push(t("recipe.minutes", { count: recipe.minutes }));
        }

        lines.push("", t("recipe.ingredients"));
        for (const ingredient of ingredients) {
            lines.push(ingredientLine(ingredient));
        }

        if (steps.length > 0) {
            lines.push("", t("recipe.steps"));
            steps.forEach((step, index) => lines.push(index + 1 + ". " + step));
        }
        return lines.join("\n");
    };
}

export function RecipeDetails({ recipe, onEdit }: { recipe: Recipe; onEdit: () => void }) {
    const { t } = useTranslation("chat");
    const [servings, setServings] = useState(recipe.servings);
    const remove = useRemoveRecipe();
    const recipeText = useRecipeText();

    const ingredients = scaleIngredients(recipe.ingredients, servings / recipe.servings);
    const steps = recipe.steps ?? [];

    return (
        <>
            <h1>{recipe.name}</h1>

            <div className="not-typeset flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <ServingsStepper servings={servings} onChange={setServings}></ServingsStepper>
                    <RecipeFacts recipe={recipe} servings={servings}></RecipeFacts>
                </div>
                <TooltipGroup>
                    <div className="ml-auto flex items-center gap-3">
                        <div className="flex items-center">
                            <IconButton label={t("recipe.edit")} icon={SquarePen} onClick={onEdit}></IconButton>
                            <IconButton label={t("sidebar.delete")} icon={Trash2} onClick={() => remove(recipe, true)}></IconButton>
                        </div>
                        <div className="flex items-center">
                            <CopyAction text={recipeText(recipe, servings)}></CopyAction>
                            <AddToBoardMenu recipe={recipe} servings={servings}></AddToBoardMenu>
                        </div>
                    </div>
                </TooltipGroup>
            </div>

            <h2 className={sectionHeadingClass}>
                {t("recipe.ingredients")}
                <SectionCount count={recipe.ingredients.length}></SectionCount>
            </h2>
            <IngredientList ingredients={ingredients} amountFirst className="not-typeset"></IngredientList>

            {steps.length > 0 && (
                <>
                    <h2 className={sectionHeadingClass}>
                        {t("recipe.steps")}
                        <SectionCount count={steps.length}></SectionCount>
                    </h2>
                    <ol>
                        {/* pr-8 keeps the room the editor's remove button takes, so a step wraps the same in view and edit */}
                        {steps.map((step, index) => (
                            <li key={index} className="pr-8">{step}</li>
                        ))}
                    </ol>
                </>
            )}

            {recipe.nutrition && (
                <>
                    <h2 className={sectionHeadingClass}>
                        {t("recipe.nutrition")}
                        <span className={cn(typeClass("caption"), "text-muted-foreground")} style={{ fontVariationSettings: fontWeights.normal }}>
                            {t("recipe.estimatedFor", { count: servings })}
                        </span>
                    </h2>
                    <Nutrition nutrition={recipe.nutrition} servings={servings}></Nutrition>
                </>
            )}
        </>
    );
}
