"use client";

import {z} from "zod";
import {type ActivityLevel, WeightGoal} from "@/user/stores/UserStore";
import {MutableRefObject, useEffect} from "react";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";
import {useZodForm} from "@/utils/FormHelper";
import {Field, FieldError, FieldLabel} from "@/components/ui/field";
import {Input} from "@/components/ui/input";

const stepSchema = z.object({
    weight: z.number().min(30).max(300),
    height: z.number().min(60).max(260),
    activityLevel: z.array(z.enum(["sedentary", "light", "moderate", "active", "very_active"])).min(1).max(1),
    selectedWeightGoal: z.array(z.enum(["lose", "maintain", "gain"])).min(1).max(1).optional(),
})

const ACTIVITY_LEVELS : { value: ActivityLevel, label: string }[] = [
    { value: "sedentary", label: "Sedentary" },
    { value: "light", label: "Light" },
    { value: "moderate", label: "Moderate" },
    { value: "active", label: "Active" },
    { value: "very_active", label: "Very active" }
];

const WEIGHT_GOALS: {value: WeightGoal, label: string}[] = [
    { value: "lose", label: "Lose weight" },
    { value: "maintain", label: "Maintain weight" },
    { value: "gain", label: "Gain weight" }
]

interface Props {
    validateRef: MutableRefObject<(() => Promise<boolean>) | null>
    // ref to access the stepper from the step
}

export default function Step2Body({validateRef}: Props) {
    const { weight, height, activityLevel, selectedWeightGoal } = useOnboardingStore();
    const set = useOnboardingStore((state) => state.set);

    const form = useZodForm(stepSchema, {
        weight: weight ?? undefined,
        height: height ?? undefined,
        activityLevel: activityLevel,
        selectedWeightGoal: selectedWeightGoal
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
                        <FieldLabel>Weight</FieldLabel>
                        <Input
                            id="weight"
                            aria-label="weight"
                            type="number"
                            min={30}
                            max={300}
                            placeholder="Enter your weight..."
                            {...form.register("weight")}
                        ></Input>
                        <FieldError errors={[form.formState.errors.weight]}></FieldError>
                    </Field>
                </div>
                <div className="flex flex-col gap-2 mb-3">
                    <Field>
                        <FieldLabel>Height</FieldLabel>
                        <Input
                            id="height"
                            aria-label="height"
                            type="number"
                            min={60}
                            max={260}
                            placeholder="Enter your height..."
                            {...form.register("height")}
                        ></Input>
                        <FieldError errors={[form.formState.errors.height]}></FieldError>
                    </Field>
                </div>
                <div className="flex flex-col gap-2 mb-2">
                    <Field>
                        <FieldLabel>Activity Level</FieldLabel>
                        <div className="flex gap-2">
                            {ACTIVITY_LEVELS.map((g) => (
                                <button
                                    key={g.value}
                                    type="button"
                                    onClick={() => form.setValue("activityLevel", g.value, { shouldValidate: true })}
                                    className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${
                                        form.watch("activityLevel") === g.value
                                            ? "bg-primary text-primary-foreground border-primary"
                                            : "border-border text-muted-foreground hover:border-primary"
                                    }`}
                                >
                                    {g.label}
                                </button>
                            ))}
                        </div>
                        <FieldError errors={[form.formState.errors.activityLevel]}></FieldError>
                    </Field>
                </div>
                <div className="flex flex-col gap-2">
                    <Field>
                        <FieldLabel>Weight goal</FieldLabel>
                        <div className="flex gap-2">
                            {WEIGHT_GOALS.map((g) => (
                                <button
                                    key={g.value}
                                    type="button"
                                    onClick={() => form.setValue("selectedWeightGoal", g.value, { shouldValidate: true })}
                                    className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${
                                        form.watch("selectedWeightGoal") === g.value
                                            ? "bg-primary text-primary-foreground border-primary"
                                            : "border-border text-muted-foreground hover:border-primary"
                                    }`}
                                >
                                    {g.label}
                                </button>
                            ))}
                        </div>
                        <FieldError errors={[form.formState.errors.activityLevel]}></FieldError>
                    </Field>
                </div>
            </div>
        </div>
    )
}