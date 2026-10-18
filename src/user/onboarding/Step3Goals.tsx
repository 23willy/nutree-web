"use client";

import {z} from "zod";
import {DIETS, MAX_SERVINGS, NUTRITION_GOALS} from "@/user/stores/UserStore";
import {MutableRefObject, useEffect} from "react";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";
import {useZodForm} from "@/hooks/useZodForm";
import {Field, FieldError, FieldLabel} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {Slider} from "@/components/ui/slider";
import {useTranslation} from "@/core/settings/hooks/useTranslation";
import onboardingJson from "@/locales/english/onboarding.json";
import {FoodPreferencesPicker, pruneForDiet} from "@/user/onboarding/FoodPreferencesPicker";
import {ChoiceRow} from "@/components/ChoiceRow";

const s = onboardingJson.onboarding.step3Goals;

const stepSchema = z.object({
    nutritionGoals: z.array(z.enum(NUTRITION_GOALS)).min(1, s.nutritionGoals.error),
    diet: z.enum(DIETS),
    foodPreferences: z.object({ love: z.array(z.string()), ratherNot: z.array(z.string()), never: z.array(z.string()) }),
    servings: z.number().int().min(1).max(MAX_SERVINGS),
    weeklyBudget: z.coerce.number().min(10, s.weeklyBudget.errorMin).max(10000, s.weeklyBudget.errorMax),
});

interface Props {
    validateRef: MutableRefObject<(() => Promise<boolean>) | null>
}

export default function Step3Goals({validateRef}: Props) {
    const { nutritionGoals, diet, foodPreferences, servings, weeklyBudget } = useOnboardingStore();
    const set = useOnboardingStore((state) => state.set);

    const { translations } = useTranslation("onboarding");
    const t = translations.onboarding?.step3Goals;

    const form = useZodForm(stepSchema, {
        nutritionGoals: nutritionGoals ?? undefined,
        diet: diet ?? "omnivore",
        foodPreferences: foodPreferences ?? { love: [], ratherNot: [], never: [] },
        servings: servings ?? 1,
        weeklyBudget: weeklyBudget ?? undefined
    });

    useEffect(() => {
        validateRef.current = async () => {
            const valid = await form.trigger()
            if (valid) {
                const data = stepSchema.parse(form.getValues());
                set({ ...data, foodPreferences: pruneForDiet(data.foodPreferences, data.diet) });
            }
            return valid;
        }
    }, [validateRef, form, set])

    return (
        <div>
            <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                    <Field>
                        <FieldLabel>{t?.nutritionGoals.label}</FieldLabel>
                        <ChoiceRow
                            multiple
                            options={NUTRITION_GOALS}
                            labels={t?.nutritionGoals.options}
                            selected={form.watch("nutritionGoals") ?? []}
                            onChange={(next) => form.setValue("nutritionGoals", next, { shouldValidate: true })}
                        />
                        <FieldError errors={[form.formState.errors.nutritionGoals && { message: t?.nutritionGoals.error }]} />
                    </Field>
                </div>
                <div className="flex flex-col gap-2">
                    <Field>
                        <FieldLabel>{t?.diet.label}</FieldLabel>
                        <ChoiceRow
                            options={DIETS}
                            labels={t?.diet.options}
                            selected={[form.watch("diet")]}
                            onChange={(next) => form.setValue("diet", next[0], { shouldValidate: true })}
                        />
                    </Field>
                </div>
                <div className="flex flex-col gap-2">
                    <Field>
                        <FieldLabel>{t?.foodPreferences.label}</FieldLabel>
                        <FoodPreferencesPicker
                            value={form.watch("foodPreferences")}
                            onChange={(value) => form.setValue("foodPreferences", value)}
                            diet={form.watch("diet")}
                            labels={t?.foodPreferences}
                        />
                    </Field>
                </div>
                <div className="flex flex-col gap-2">
                    <Field>
                        <FieldLabel>{t?.servings.title}</FieldLabel>
                        <Slider
                            label={t?.servings.label}
                            min={1}
                            max={MAX_SERVINGS}
                            step={1}
                            value={form.watch("servings")}
                            onChange={(v) => form.setValue("servings", v as number, { shouldValidate: true })}
                            formatValue={(v) => v === MAX_SERVINGS ? `${v}+` : String(v)}
                            className="h-9"
                        />
                    </Field>
                </div>
                <div className="flex flex-col gap-2">
                    <Field>
                        <FieldLabel htmlFor="weeklyBudget">{t?.weeklyBudget.label}</FieldLabel>
                        <Input
                            id="weeklyBudget"
                            type="number"
                            min={10}
                            max={10000}
                            placeholder={t?.weeklyBudget.placeholder}
                            aria-invalid={!!form.formState.errors.weeklyBudget}
                            {...form.register("weeklyBudget")}
                        />
                        <FieldError errors={[
                            form.formState.errors.weeklyBudget && {
                                message: ({
                                    [s.weeklyBudget.errorMin]: t?.weeklyBudget.errorMin,
                                    [s.weeklyBudget.errorMax]: t?.weeklyBudget.errorMax,
                                } as Record<string, string | undefined>)[form.formState.errors.weeklyBudget.message ?? ''] ?? form.formState.errors.weeklyBudget.message
                            }
                        ]} />
                    </Field>
                </div>
            </div>
        </div>
    )
}
