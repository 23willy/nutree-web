"use client";

import {z} from "zod";
import {DIETS, NUTRITION_GOALS} from "@/features/user/stores/UserStore";
import {MutableRefObject, useEffect} from "react";
import {useOnboardingStore} from "@/features/user/stores/OnboardingStore";
import {useZodForm} from "@/hooks/useZodForm";
import {Field, FieldError, FieldLabel} from "@/components/ui/field";
import {useTranslation} from "@/features/settings/hooks/useTranslation";
import onboardingJson from "@/locales/english/onboarding.json";
import {foodEntrySchema, FoodPreferencesPicker, pruneForDiet} from "@/features/user/onboarding/components/FoodPreferencesPicker";
import {ChoiceRow} from "@/components/ChoiceRow";

const s = onboardingJson.onboarding.step3Goals;

const stepSchema = z.object({
    nutritionGoals: z.array(z.enum(NUTRITION_GOALS)).min(1, s.nutritionGoals.error),
    diet: z.enum(DIETS),
    foodPreferences: z.object({ love: z.array(foodEntrySchema), ratherNot: z.array(foodEntrySchema), never: z.array(foodEntrySchema) }),
});

interface Props {
    validateRef: MutableRefObject<(() => Promise<boolean>) | null>
}

export default function Step3Goals({validateRef}: Props) {
    const { nutritionGoals, diet, foodPreferences } = useOnboardingStore();
    const set = useOnboardingStore((state) => state.set);

    const { translations } = useTranslation("onboarding");
    const t = translations.onboarding?.step3Goals;

    const form = useZodForm(stepSchema, {
        nutritionGoals: nutritionGoals ?? undefined,
        diet: diet ?? "omnivore",
        foodPreferences: foodPreferences ?? { love: [], ratherNot: [], never: [] },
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
                        <FieldError errors={[form.formState.errors.foodPreferences && { message: t?.foodPreferences.invalid }]} />
                    </Field>
                </div>
            </div>
        </div>
    )
}
