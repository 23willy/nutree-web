"use client";

import {z} from "zod";
import {NutritionGoal, NutritionPreference} from "@/user/stores/UserStore";
import {MutableRefObject, useEffect} from "react";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";
import {useZodForm} from "@/utils/FormHelper";

const stepSchema = z.object({
    selectedGoals: z.array(z.enum(["healthy", "sustainable", "cheap"])).min(1, "Select at least one goal"),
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
    const { selectedGoals, nutritionPreferences, weeklyBudget, householdSize } = useOnboardingStore();
    const set = useOnboardingStore((state) => state.set);

    const form = useZodForm(stepSchema, {
        selectedGoals: selectedGoals ?? undefined,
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

            </div>
        </div>
    )
}

