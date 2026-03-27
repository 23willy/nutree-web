"use client";

import {z} from "zod";
import {NutritionGoal, NutritionPreference} from "@/user/stores/UserStore";
import {MutableRefObject, useEffect} from "react";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";
import {useZodForm} from "@/utils/FormHelper";
import {Field, FieldError, FieldLabel} from "@/components/ui/field";
import {Input} from "@/components/ui/input";

const stepSchema = z.object({
    nutritionGoals: z.array(z.enum(["healthy", "sustainable", "cheap"])).min(1, "Please select at least one goal!"),
    nutritionPreferences: z.array(z.enum(["vegetarian", "vegan", "pescetarian", "gluten-free", "dairy-free"])),
    weeklyBudget: z.number().min(10).max(10000),
    householdSize: z.number().min(1).max(50),
});

const NUTRITION_GOALS : { value: NutritionGoal, label: string}[] = [
    { value: "healthy", label: "Healthy" },
    { value: "sustainable", label: "Sustainable" },
    { value: "cheap", label: "Cheap" }
];

const NUTRITION_PREFERENCES : { value: NutritionPreference, label: string}[] = [
    { value: "vegetarian", label: "Vegetarian" },
    { value: "vegan", label: "Vegan" },
    { value: "pescetarian", label: "Pescetarian" },
    { value: "gluten-free", label: "Gluten-free" },
    { value: "dairy-free", label: "Dairy-free" }
];

interface Props {
    validateRef: MutableRefObject<(() => Promise<boolean>) | null>
    // ref to access the stepper from the step
}

export default function Step3Goals({validateRef}: Props) {
    const { nutritionGoals, nutritionPreferences, weeklyBudget, householdSize } = useOnboardingStore();
    const set = useOnboardingStore((state) => state.set);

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
                set(form.getValues());
            }
            return valid;
        }
    }, [validateRef, form, set])

    return (
        <div>
            <div>
                <div className="flex flex-col gap-2 mb-2">
                    <Field>
                        <FieldLabel>Your goals</FieldLabel>
                        <div className="flex gap-2">
                            {NUTRITION_GOALS.map((g) => (
                                <button
                                    key={g.value}
                                    type="button"
                                    onClick={() => {
                                        const current = form.getValues("nutritionGoals") ?? [];
                                        const next = current.includes(g.value)
                                            ? current.filter((v) => v !== g.value)
                                            : [...current, g.value];
                                        form.setValue("nutritionGoals", next, { shouldValidate: true });
                                    }}
                                    className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${
                                        (form.watch("nutritionGoals") ?? []).includes(g.value)
                                            ? "bg-primary text-primary-foreground border-primary"
                                            : "border-border text-muted-foreground hover:border-primary"
                                    }`}
                                >
                                    {g.label}
                                </button>
                            ))}
                        </div>
                        <FieldError errors={[form.formState.errors.nutritionGoals]}></FieldError>
                    </Field>
                </div>
                <div className="flex flex-col gap-2 mb-2">
                    <Field>
                        <FieldLabel>Your preferences</FieldLabel>
                        <div className="flex gap-2">
                            {NUTRITION_PREFERENCES.map((g) => (
                                <button
                                    key={g.value}
                                    type="button"
                                    onClick={() => {
                                        const current = form.getValues("nutritionPreferences") ?? [];
                                        const next = current.includes(g.value)
                                            ? current.filter((v) => v !== g.value)
                                            : [...current, g.value];
                                        form.setValue("nutritionPreferences", next, { shouldValidate: true });
                                    }}
                                    className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${
                                        (form.watch("nutritionPreferences") ?? []).includes(g.value)
                                            ? "bg-primary text-primary-foreground border-primary"
                                            : "border-border text-muted-foreground hover:border-primary"
                                    }`}
                                >
                                    {g.label}
                                </button>
                            ))}
                        </div>
                        <FieldError errors={[form.formState.errors.nutritionPreferences]}></FieldError>
                    </Field>
                </div>
                <div className="flex flex-col gap-2 mb-3">
                    <Field>
                        <FieldLabel>Your budget</FieldLabel>
                        <Input
                            id="weeklyBudget"
                            aria-label="weeklyBudget"
                            type="number"
                            min={10}
                            max={10000}
                            placeholder="Please add your estimated weekly budget..."
                            {...form.register("weeklyBudget")}
                        ></Input>
                        <FieldError errors={[form.formState.errors.weeklyBudget]}></FieldError>
                    </Field>
                </div>
                <div className="flex flex-col gap-2 mb-3">
                    <Field>
                        <FieldLabel>Household size</FieldLabel>
                        <Input
                            id="householdSize"
                            aria-label="householdSize"
                            type="number"
                            min={10}
                            max={10000}
                            placeholder="Please enter your household size..."
                            {...form.register("householdSize")}
                        ></Input>
                        <FieldError errors={[form.formState.errors.householdSize]}></FieldError>
                    </Field>
                </div>
            </div>
        </div>
    )
}

