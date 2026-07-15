"use client";

import {z} from "zod";
import {NutritionGoal, NutritionPreference} from "@/user/stores/UserStore";
import {MutableRefObject, useEffect} from "react";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";
import {useZodForm} from "@/hooks/useZodForm";
import {Field, FieldError, FieldLabel} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {useTranslation} from "@/core/settings/hooks/useTranslation";
import onboardingJson from "@/locales/english/onboarding.json";

const s = onboardingJson.onboarding.step3Goals;

const stepSchema = z.object({
    nutritionGoals: z.array(z.enum(["healthy", "sustainable", "cheap"])).min(1, s.nutritionGoals.error),
    nutritionPreferences: z.array(z.enum(["vegetarian", "vegan", "pescetarian", "gluten-free", "dairy-free"])),
    weeklyBudget: z.coerce.number().min(10, s.weeklyBudget.errorMin).max(10000, s.weeklyBudget.errorMax),
    householdSize: z.coerce.number().min(1, s.householdSize.errorMin).max(50, s.householdSize.errorMax),
});

const NUTRITION_GOALS: NutritionGoal[] = ["healthy", "sustainable", "cheap"];
const NUTRITION_PREFERENCES: NutritionPreference[] = ["vegetarian", "vegan", "pescetarian", "gluten-free", "dairy-free"];

interface Props {
    validateRef: MutableRefObject<(() => Promise<boolean>) | null>
}

export default function Step3Goals({validateRef}: Props) {
    const { nutritionGoals, nutritionPreferences, weeklyBudget, householdSize } = useOnboardingStore();
    const set = useOnboardingStore((state) => state.set);

    const { translations } = useTranslation("onboarding");
    const t = translations.onboarding?.step3Goals;

    const form = useZodForm(stepSchema, {
        nutritionGoals: nutritionGoals ?? undefined,
        nutritionPreferences: nutritionPreferences ?? undefined,
        weeklyBudget: weeklyBudget ?? undefined,
        householdSize: householdSize ?? undefined
    });

    useEffect(() => {
        validateRef.current = async () => {
            const valid = await form.trigger()
            if (valid) {
                set(stepSchema.parse(form.getValues()));
            }
            return valid;
        }
    }, [validateRef, form, set])

    return (
        <div>
            <div>
                <div className="flex flex-col gap-2 mb-2">
                    <Field>
                        <FieldLabel>{t?.nutritionGoals.label}</FieldLabel>
                        <div className="flex gap-2">
                            {NUTRITION_GOALS.map((value) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => {
                                        const current = form.getValues("nutritionGoals") ?? [];
                                        const next = current.includes(value)
                                            ? current.filter((v) => v !== value)
                                            : [...current, value];
                                        form.setValue("nutritionGoals", next, { shouldValidate: true });
                                    }}
                                    className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${
                                        (form.watch("nutritionGoals") ?? []).includes(value)
                                            ? "bg-primary text-primary-foreground border-primary"
                                            : "border-border text-muted-foreground hover:border-primary"
                                    }`}
                                >
                                    {t?.nutritionGoals.options[value]}
                                </button>
                            ))}
                        </div>
                        <FieldError errors={[form.formState.errors.nutritionGoals && { message: t?.nutritionGoals.error }]} />
                    </Field>
                </div>
                <div className="flex flex-col gap-2 mb-2">
                    <Field>
                        <FieldLabel>{t?.nutritionPreferences.label}</FieldLabel>
                        <div className="flex gap-2">
                            {NUTRITION_PREFERENCES.map((value) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => {
                                        const current = form.getValues("nutritionPreferences") ?? [];
                                        const next = current.includes(value)
                                            ? current.filter((v) => v !== value)
                                            : [...current, value];
                                        form.setValue("nutritionPreferences", next, { shouldValidate: true });
                                    }}
                                    className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${
                                        (form.watch("nutritionPreferences") ?? []).includes(value)
                                            ? "bg-primary text-primary-foreground border-primary"
                                            : "border-border text-muted-foreground hover:border-primary"
                                    }`}
                                >
                                    {t?.nutritionPreferences.options[value]}
                                </button>
                            ))}
                        </div>
                        <FieldError errors={[form.formState.errors.nutritionPreferences]} />
                    </Field>
                </div>
                <div className="flex flex-col gap-2 mb-3">
                    <Field>
                        <FieldLabel>{t?.weeklyBudget.label}</FieldLabel>
                        <Input
                            id="weeklyBudget"
                            aria-label="weeklyBudget"
                            type="number"
                            min={10}
                            max={10000}
                            placeholder={t?.weeklyBudget.placeholder}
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
                <div className="flex flex-col gap-2 mb-3">
                    <Field>
                        <FieldLabel>{t?.householdSize.label}</FieldLabel>
                        <Input
                            id="householdSize"
                            aria-label="householdSize"
                            type="number"
                            min={1}
                            max={50}
                            placeholder={t?.householdSize.placeholder}
                            {...form.register("householdSize")}
                        />
                        <FieldError errors={[
                            form.formState.errors.householdSize && {
                                message: ({
                                    [s.householdSize.errorMin]: t?.householdSize.errorMin,
                                    [s.householdSize.errorMax]: t?.householdSize.errorMax,
                                } as Record<string, string | undefined>)[form.formState.errors.householdSize.message ?? ''] ?? form.formState.errors.householdSize.message
                            }
                        ]} />
                    </Field>
                </div>
            </div>
        </div>
    )
}
