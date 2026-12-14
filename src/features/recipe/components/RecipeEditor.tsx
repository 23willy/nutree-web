import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { typeClass } from "@/lib/type-scale";
import { fontWeights } from "@/lib/font-weight";
import { Toaster, toast, toastCancelButtonClass } from "@/components/ui/sonner";
import { spring } from "@/lib/springs";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { ChatNutrition, ChatRecipe } from "@/features/chat/chat.schemas";
import { ServingsStepper } from "@/features/chat/components/ChatSidebar";
import { IngredientFields } from "@/features/recipe/components/IngredientFields";
import { StepFields } from "@/features/recipe/components/StepFields";
import { AutoWidthInput, inlineFieldClass } from "@/features/recipe/components/InlineField";
import { nutritionGridClass, sectionHeadingClass } from "@/features/recipe/components/RecipeDetails";

export function toNumber(text: string): number | undefined {
    if (text === "") {
        return undefined;
    }
    return Number(text);
}

export function completeNutrition({ kcal, protein, carbs, fat }: Partial<ChatNutrition>): ChatNutrition | undefined {
    if (kcal === undefined || protein === undefined || carbs === undefined || fat === undefined) {
        return undefined;
    }
    return { kcal, protein, carbs, fat };
}

// the reading view shows rounded totals for all servings, so the editor opens on the same numbers
function roundedNutrition(nutrition: ChatNutrition | undefined, servings: number): Partial<ChatNutrition> {
    if (!nutrition) {
        return {};
    }
    return {
        kcal: Math.round(nutrition.kcal * servings),
        protein: Math.round(nutrition.protein * servings),
        carbs: Math.round(nutrition.carbs * servings),
        fat: Math.round(nutrition.fat * servings)
    };
}

function perServing(nutrition: ChatNutrition | undefined, servings: number): ChatNutrition | undefined {
    if (!nutrition) {
        return undefined;
    }
    return { kcal: nutrition.kcal / servings, protein: nutrition.protein / servings, carbs: nutrition.carbs / servings, fat: nutrition.fat / servings };
}

type NumberFieldProps = {
    label: string;
    value: number | undefined;
    onChange: (value: number | undefined) => void;
    className?: string;
};

// as wide as its value, so a unit right after it sits one space away like in the reading view
function NumberField({ label, value, onChange, className }: NumberFieldProps) {
    return (
        <AutoWidthInput
            numeric
            value={value === undefined ? "" : String(value)}
            aria-label={label}
            onChange={(event) => onChange(toNumber(event.target.value))}
            className={className}
        ></AutoWidthInput>
    );
}

type NutritionFieldProps = {
    name: string;
    unit: string;
    value: number | undefined;
    onChange: (value: number | undefined) => void;
};

// the reading view's cell: the field frame sits 12px from label and unit (its text 16px, like the view); a filled 24px field keeps the view's 20px line (-my-0.5)
function NutritionField({ name, unit, value, onChange }: NutritionFieldProps) {
    const { t } = useTranslation("chat");
    const [startedFilled] = useState(value !== undefined);

    return (
        <label className={cn("flex items-center gap-3", startedFilled && "-my-0.5")}>
            <span className="text-muted-foreground">{t("recipe." + name)}</span>
            <NumberField label={t("recipe." + name)} value={value} onChange={onChange} className="mx-0"></NumberField>
            <span className="pointer-events-none shrink-0">{unit}</span>
        </label>
    );
}

const EDIT_TOAST_ID = "recipe-editor";
const EDIT_TOASTER_ID = "recipe-editor";

// the editor's Save/Cancel toast lives in its own toaster: in the shared one, the cookie banner or an undo toast stacks in front and covers Save
// same corner as every toast (bottom right), drawn one z step above sonner's own 999999999 so the cookie banner can never sit on top of Save
export function EditToaster() {
    return <Toaster id={EDIT_TOASTER_ID} position="bottom-right" style={{ zIndex: 1000000000 }}></Toaster>;
}

// info only: shows once the draft differs from what was opened, Save/Cancel live in the editor toast; hangs in the gap between header and content
export function UnsavedPill({ show }: { show: boolean }) {
    const { t } = useTranslation("chat");

    return (
        <div className="not-typeset pointer-events-none sticky top-24 z-10 flex h-0 justify-center" aria-live="polite">
            <AnimatePresence>
                {show && (
                    <motion.span
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0, transition: spring.moderate }}
                        exit={{ opacity: 0, y: -4, transition: spring.moderate.exit }}
                        className={cn(typeClass("caption"), "-mt-[34px] flex h-7 items-center gap-2 rounded-full bg-surface-3 px-3 text-muted-foreground shadow-surface-2")}
                    >
                        <span className="size-1.5 rounded-full bg-brand-amber" aria-hidden></span>
                        {t("recipe.unsavedChanges")}
                    </motion.span>
                )}
            </AnimatePresence>
        </div>
    );
}

type EditToastOptions = {
    isNew: boolean;
    canSave: boolean;
    save: () => boolean;
    onCancel: () => void;
};

// one toast stays up while editing and is updated in place; a click on Save keeps it open when the draft can't be saved yet,
// Cancel is our own button because sonner ignores its built-in cancel on a non-dismissible toast
export function useEditToast({ isNew, canSave, save, onCancel }: EditToastOptions) {
    const { t } = useTranslation("chat");

    useEffect(() => {
        toast(isNew ? t("recipe.newToast") : t("recipe.editToast"), {
            id: EDIT_TOAST_ID,
            toasterId: EDIT_TOASTER_ID,
            duration: Infinity,
            // as wide as its text instead of the toaster's fixed width: title on line 1, the hint under it
            className: "sm:w-max sm:max-w-[calc(100vw-2rem)]",
            dismissible: false,
            description: canSave ? undefined : t("recipe.saveHint"),
            action: {
                label: t("recipe.saveChanges"),
                onClick: (event) => {
                    if (!save()) {
                        event.preventDefault();
                    }
                }
            },
            cancel: <button type="button" className={toastCancelButtonClass} onClick={onCancel}>{t("recipe.cancel")}</button>
        });
    });

    useEffect(() => () => {
        toast.dismiss(EDIT_TOAST_ID);
    }, []);
}

type RecipeEditorProps = {
    recipe: ChatRecipe;
    isNew?: boolean;
    onSave: (recipe: ChatRecipe) => void;
    onCancel: () => void;
};

// edits a recipe in place on a raised card, line for line where the reading view has it; empty fields get the app's input frame
export function RecipeEditor({ recipe, isNew = false, onSave, onCancel }: RecipeEditorProps) {
    const { t } = useTranslation("chat");

    const [name, setName] = useState(recipe.name);
    const [servings, setServings] = useState(recipe.servings);
    const [minutes, setMinutes] = useState(recipe.minutes);
    const [ingredients, setIngredients] = useState(recipe.ingredients);
    const [steps, setSteps] = useState(recipe.steps?.length ? recipe.steps : [""]);
    const [nutrition, setNutrition] = useState(roundedNutrition(recipe.nutrition, recipe.servings));

    const draft = JSON.stringify({ name, servings, minutes, ingredients, steps, nutrition });
    const [opened] = useState(draft);
    const dirty = draft !== opened;

    const filledIngredients = ingredients.filter((ingredient) => ingredient.name.trim() !== "");
    const canSave = name.trim() !== "" && filledIngredients.length > 0;

    function save(): boolean {
        if (!canSave) {
            return false;
        }

        onSave({
            name: name.trim(),
            servings,
            minutes: minutes ? Math.round(minutes) : undefined,
            ingredients: filledIngredients,
            steps: steps.map((step) => step.trim()).filter((step) => step !== ""),
            nutrition: perServing(completeNutrition(nutrition), servings)
        });
        return true;
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        save();
    }

    useEditToast({ isNew, canSave, save, onCancel });

    return (
        <form onSubmit={submit} className="-mx-3 -mt-2 mb-20 rounded-2xl bg-surface-1 px-3 pt-2 pb-4 shadow-surface-2 sm:-mx-6 sm:-mt-6 sm:px-6 sm:pt-6 sm:pb-6">
            <UnsavedPill show={dirty}></UnsavedPill>
            <h1 className="mt-0">
                <input
                    autoFocus={isNew}
                    value={name}
                    placeholder={t("recipe.rename")}
                    aria-label={t("recipe.rename")}
                    onChange={(event) => setName(event.target.value)}
                    className={cn(inlineFieldClass, "-mx-2 w-[calc(100%+1rem)] rounded-lg text-[length:inherit] leading-[inherit]")}
                ></input>
            </h1>

            <div className="not-typeset flex min-h-7 items-center gap-3">
                <ServingsStepper servings={servings} onChange={setServings}></ServingsStepper>
                <label className={cn(typeClass("caption"), "flex items-center gap-3 text-muted-foreground")}>
                    <NumberField label={t("recipe.minutesLabel")} value={minutes} onChange={setMinutes} className="mx-0"></NumberField>
                    {t("recipe.minutesUnit")}
                </label>
            </div>

            <IngredientFields ingredients={ingredients} onChange={setIngredients}></IngredientFields>

            <StepFields steps={steps} onChange={setSteps}></StepFields>

            <h2 className={sectionHeadingClass}>
                {t("recipe.nutrition")}
                <span className={cn(typeClass("caption"), "text-muted-foreground")} style={{ fontVariationSettings: fontWeights.normal }}>
                    {t("recipe.estimatedFor", { count: servings })}
                </span>
            </h2>
            <div className={nutritionGridClass}>
                <NutritionField name="energy" unit={t("recipe.kcalUnit")} value={nutrition.kcal} onChange={(kcal) => setNutrition({ ...nutrition, kcal })}></NutritionField>
                <NutritionField name="protein" unit={t("recipe.gramsUnit")} value={nutrition.protein} onChange={(protein) => setNutrition({ ...nutrition, protein })}></NutritionField>
                <NutritionField name="carbs" unit={t("recipe.gramsUnit")} value={nutrition.carbs} onChange={(carbs) => setNutrition({ ...nutrition, carbs })}></NutritionField>
                <NutritionField name="fat" unit={t("recipe.gramsUnit")} value={nutrition.fat} onChange={(fat) => setNutrition({ ...nutrition, fat })}></NutritionField>
            </div>

            <button type="submit" hidden></button>
        </form>
    );
}
