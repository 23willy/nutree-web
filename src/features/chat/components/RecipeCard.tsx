import { useRef, useState, type KeyboardEvent } from "react";
import { Bookmark } from "lucide-react";
import { cn } from "@/lib/utils";
import { surfaceClasses } from "@/lib/surface-classes";
import { typeClass } from "@/lib/type-scale";
import { fieldTouchClass } from "@/lib/size-context";
import { fontWeights } from "@/lib/font-weight";
import { FluidHoverHighlight } from "@/components/fluid-hover-highlight";
import { useFluidHover, useRegisterFluidHoverItem } from "@/hooks/use-fluid-hover";
import { useTouchPrimary } from "@/hooks/use-touch-primary";
import { ChatIngredient, ChatRecipe } from "@/features/chat/chat.schemas";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { useRecipeStore } from "@/features/recipe/stores/RecipeStore";

type RegisterItem = (index: number, element: HTMLElement | null) => void;

function blurOnEnter(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
        event.currentTarget.blur();
    }
}

export type UnitLabels = Record<string, { one: string; other: string }>;

export function unitLabel(unit: string, amount: number | null, units: UnitLabels): string {
    const labels = units[unit];

    if (!labels) {
        return unit;
    }
    if (amount === 1) {
        return labels.one;
    }
    return labels.other;
}

// the recipe page always names the unit, also where the piece unit has no label of its own ("4 pieces", not "4")
export function pageUnitLabel(unit: string, amount: number | null, units: UnitLabels, pieces: { one: string; other: string }): string {
    const label = unitLabel(unit, amount, units);

    if (label !== "") {
        return label;
    }
    if (amount === 1) {
        return pieces.one;
    }
    return pieces.other;
}

export function formatAmount({ amount, unit }: ChatIngredient, units: UnitLabels): string {
    return [amount, unitLabel(unit, amount, units)].filter((part) => part !== null && part !== "").join(" ");
}

function SaveButton({ saved, onToggle }: { saved: boolean; onToggle: () => void }) {
    const { t } = useTranslation("chat");
    const touch = useTouchPrimary();

    return (
        <button
            type="button"
            aria-label={saved ? t("recipe.unsave") : t("recipe.save")}
            aria-pressed={saved}
            onClick={onToggle}
            className={cn(
                "grid size-7 place-items-center rounded-md text-muted-foreground transition-opacity duration-80 hover:bg-hover hover:text-foreground",
                !saved && !touch && "opacity-0 group-hover/card:opacity-100 focus-visible:opacity-100"
            )}
        >
            <Bookmark size={16} fill={saved ? "currentColor" : "none"} />
        </button>
    );
}

type IngredientRowProps = {
    ingredient: ChatIngredient;
    index: number;
    registerItem: RegisterItem;
    lineHidden: boolean;
    amountFirst: boolean;
};

function IngredientRow({ ingredient, index, registerItem, lineHidden, amountFirst }: IngredientRowProps) {
    const { t, translations } = useTranslation("chat");
    const ref = useRef<HTMLLIElement>(null);
    useRegisterFluidHoverItem(registerItem, index, ref);

    return (
        <li
            ref={ref}
            className={cn(
                typeClass("body"),
                "relative flex min-h-8 items-center justify-between gap-3 border-b border-active px-2 py-1 transition-colors duration-80 last:border-b-0",
                amountFirst && "col-span-2 grid grid-cols-subgrid justify-normal gap-x-6",
                lineHidden && "border-transparent"
            )}
        >
            {amountFirst && (
                <span className="flex gap-1 text-muted-foreground">
                    {ingredient.amount !== null && <span className="tabular-nums">{ingredient.amount}</span>}
                    <span>{pageUnitLabel(ingredient.unit, ingredient.amount, translations.units, { one: t("recipe.piece"), other: t("recipe.pieces") })}</span>
                </span>
            )}
            <span>
                {ingredient.name}
                {ingredient.extra && <span className="text-muted-foreground">,<span className="ml-2">{ingredient.extra}</span></span>}
            </span>
            {!amountFirst && <span className="text-muted-foreground tabular-nums">{formatAmount(ingredient, translations.units)}</span>}
        </li>
    );
}

// amountFirst (recipe page) puts the amount in a fixed column before the name, so the page and its editor line up
export function IngredientList({ ingredients, amountFirst = false, className }: { ingredients: ChatIngredient[]; amountFirst?: boolean; className?: string }) {
    const listRef = useRef<HTMLUListElement>(null);
    const hover = useFluidHover(listRef, { gapClick: false });

    return (
        <ul ref={listRef} {...hover.handlers} className={cn("relative -mx-2 flex flex-col", amountFirst && "grid grid-cols-[6rem_minmax(0,1fr)]", className)}>
            <FluidHoverHighlight hover={hover} className="rounded-sm"></FluidHoverHighlight>
            {ingredients.map((ingredient, index) => (
                <IngredientRow
                    key={index}
                    ingredient={ingredient}
                    index={index}
                    registerItem={hover.registerItem}
                    lineHidden={hover.activeIndex === index || hover.activeIndex === index + 1}
                    amountFirst={amountFirst}
                ></IngredientRow>
            ))}
        </ul>
    );
}

export function RecipeCard({ recipe, messageId, onSave }: { recipe: ChatRecipe; messageId: string; onSave?: () => void }) {
    const { t } = useTranslation("chat");

    const savedRecipe = useRecipeStore((state) => state.recipes.find((item) => item.id === messageId));
    const saveRecipe = useRecipeStore((state) => state.saveRecipe);
    const removeRecipe = useRecipeStore((state) => state.removeRecipe);
    const renameRecipe = useRecipeStore((state) => state.renameRecipe);

    const [name, setName] = useState(savedRecipe?.name ?? recipe.name);

    function toggleSaved() {
        if (savedRecipe) {
            removeRecipe(messageId);
            return;
        }
        saveRecipe(messageId, { ...recipe, name });
        onSave?.();
    }

    function commitName() {
        const trimmed = name.trim();

        if (trimmed === "") {
            setName(savedRecipe?.name ?? recipe.name);
            return;
        }
        if (savedRecipe) {
            renameRecipe(messageId, trimmed);
        }
    }

    return (
        <div className={cn("group/card rounded-xl p-4", surfaceClasses(2, 2))}>
            <div className="-mx-2 flex items-center justify-between gap-3 border-b border-dashed border-active px-2 pb-3">
                <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    onBlur={commitName}
                    onKeyDown={blurOnEnter}
                    aria-label={t("recipe.rename")}
                    className={cn(typeClass("subtitle"), fieldTouchClass, "-mx-1 min-w-0 flex-1 rounded-md bg-transparent px-1 outline-none hover:bg-hover focus:bg-hover")}
                    style={{ fontVariationSettings: fontWeights.semibold }}
                />
                <div className="flex items-center gap-2">
                    <span className={cn(typeClass("caption"), "text-muted-foreground")}>
                        {t("recipe.servings", { count: recipe.servings })}
                    </span>
                    <SaveButton saved={savedRecipe !== undefined} onToggle={toggleSaved} />
                </div>
            </div>
            <IngredientList ingredients={recipe.ingredients} className="mt-2"></IngredientList>
        </div>
    );
}
