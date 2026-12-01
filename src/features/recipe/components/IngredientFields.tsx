import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { typeClass } from "@/lib/type-scale";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { ChatIngredient, UNITS } from "@/features/chat/chat.schemas";
import { IconButton } from "@/features/chat/components/ChatSidebar";
import { pageUnitLabel } from "@/features/chat/components/RecipeCard";
import { SectionCount, sectionHeadingClass } from "@/features/recipe/components/RecipeDetails";
import { AutoWidthInput, rowActionClass } from "@/features/recipe/components/InlineField";

const EMPTY_INGREDIENT: ChatIngredient = { name: "", amount: null, unit: "piece" };

type IngredientRowProps = {
    ingredient: ChatIngredient;
    index: number;
    onChange: (patch: Partial<ChatIngredient>) => void;
    onRemove: () => void;
    onEnter: () => void;
};

// the reading view's row (32px, px-2, gap-3, the w-29 amount column) with its text made editable in place:
// amount + unit right-aligned and muted like "200 g", name then ", note" inline; the empty note only shows its placeholder on hover/focus
function IngredientRow({ ingredient, index, onChange, onRemove, onEnter }: IngredientRowProps) {
    const { t, translations } = useTranslation("chat");
    const amount = ingredient.amount === null ? "" : String(ingredient.amount);
    // a row whose name started empty shows framed fields for the whole edit (see AutoWidthInput), so its comma keeps clear of the frame
    const [framed] = useState(ingredient.name === "");

    function pickUnit(next: string) {
        const unit = UNITS.find((candidate) => candidate === next);

        if (unit) {
            onChange({ unit });
        }
    }

    function handleKey(event: KeyboardEvent<HTMLInputElement>) {
        if (event.key === "Enter") {
            event.preventDefault();
            onEnter();
        }
    }

    return (
        <li className={cn(typeClass("body"), "group/row col-span-3 grid min-h-8 grid-cols-subgrid items-center gap-x-6 border-b border-active px-2 py-px last:border-b-0")}>
            <div className="flex items-center text-muted-foreground">
                <AutoWidthInput
                    numeric
                    value={amount}
                    aria-label={t("recipe.amount")}
                    onChange={(event) => onChange({ amount: event.target.value === "" ? null : Number(event.target.value) })}
                    onKeyDown={handleKey}
                    slotClassName="mr-1 min-w-8"
                    className="shrink-0"
                    inputClassName="focus:text-foreground"
                ></AutoWidthInput>
                <Select value={ingredient.unit} onValueChange={pickUnit} size="compact">
                    <SelectTrigger
                        variant="borderless"
                        aria-label={t("recipe.unit")}
                        className={cn(typeClass("body"), "-mr-1 h-6 w-auto min-w-0 gap-0 border-0 px-1 text-muted-foreground [&>svg]:hidden")}
                    ></SelectTrigger>
                    <SelectContent>
                        {UNITS.map((unit, unitIndex) => (
                            <SelectItem key={unit} index={unitIndex} value={unit}>{pageUnitLabel(unit, ingredient.amount, translations.units, { one: t("recipe.piece"), other: t("recipe.pieces") })}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div className="flex min-w-0 flex-1 flex-wrap items-center">
                <AutoWidthInput
                    data-ingredient={index}
                    value={ingredient.name}
                    placeholder={t("recipe.ingredientName")}
                    aria-label={t("recipe.ingredientName")}
                    onChange={(event) => onChange({ name: event.target.value })}
                    onKeyDown={handleKey}
                ></AutoWidthInput>
                {/* the comma always takes its space, so typing the first letter of a note doesn't push the note over */}
                <span className={cn("text-muted-foreground", framed && "ml-3", !ingredient.extra && "invisible")}>,</span>
                <AutoWidthInput
                    value={ingredient.extra ?? ""}
                    placeholder={t("recipe.note")}
                    aria-label={t("recipe.note")}
                    onChange={(event) => onChange({ extra: event.target.value })}
                    onKeyDown={handleKey}
                    emptySlot={false}
                    className="ml-1"
                    inputClassName="text-muted-foreground placeholder:text-transparent group-hover/row:placeholder:text-muted-foreground group-focus-within/row:placeholder:text-muted-foreground"
                ></AutoWidthInput>
            </div>
            <div className={rowActionClass}>
                <IconButton label={t("recipe.remove")} icon={X} onClick={onRemove}></IconButton>
            </div>
        </li>
    );
}

export function IngredientFields({ ingredients, onChange }: { ingredients: ChatIngredient[]; onChange: (ingredients: ChatIngredient[]) => void }) {
    const { t } = useTranslation("chat");
    const listRef = useRef<HTMLUListElement>(null);
    const focusIndex = useRef<number | null>(null);

    // a row added by Enter or the button gets the cursor in its name field once it has rendered
    useEffect(() => {
        if (focusIndex.current === null) {
            return;
        }
        listRef.current?.querySelector<HTMLInputElement>(`[data-ingredient="${focusIndex.current}"]`)?.focus();
        focusIndex.current = null;
    });

    function change(index: number, patch: Partial<ChatIngredient>) {
        onChange(ingredients.map((ingredient, i) => (i === index ? { ...ingredient, ...patch } : ingredient)));
    }

    function insertAfter(index: number) {
        focusIndex.current = index + 1;
        onChange(ingredients.toSpliced(index + 1, 0, EMPTY_INGREDIENT));
    }

    return (
        <>
            <h2 className={sectionHeadingClass}>
                {t("recipe.ingredients")}
                <SectionCount count={ingredients.filter((ingredient) => ingredient.name.trim() !== "").length}></SectionCount>
                <span className="not-typeset -my-1.5 ml-auto">
                    <IconButton label={t("recipe.addIngredient")} icon={Plus} onClick={() => insertAfter(ingredients.length - 1)}></IconButton>
                </span>
            </h2>
            <div className="not-typeset">
            <ul ref={listRef} className="-mx-2 grid grid-cols-[6rem_minmax(0,1fr)_auto]">
                {ingredients.map((ingredient, index) => (
                    <IngredientRow
                        key={index}
                        index={index}
                        ingredient={ingredient}
                        onChange={(patch) => change(index, patch)}
                        onRemove={() => onChange(ingredients.toSpliced(index, 1))}
                        onEnter={() => insertAfter(index)}
                    ></IngredientRow>
                ))}
            </ul>
            </div>
        </>
    );
}
