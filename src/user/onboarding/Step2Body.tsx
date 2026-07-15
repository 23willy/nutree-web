"use client";

import {z} from "zod";
import {type ActivityLevel, WeightGoal} from "@/user/stores/UserStore";
import {MutableRefObject, useEffect} from "react";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";
import {useZodForm} from "@/hooks/useZodForm";
import {Field, FieldError, FieldLabel} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {useTranslation} from "@/core/settings/hooks/useTranslation";
import onboardingJson from "@/locales/english/onboarding.json";

const s = onboardingJson.onboarding.step2Body;

const stepSchema = z.object({
    weight: z.coerce.number().min(30, s.weight.errorMin).max(300, s.weight.errorMax),
    height: z.coerce.number().min(60, s.height.errorMin).max(260, s.height.errorMax),
    activityLevel: z.enum(["sedentary", "light", "moderate", "active", "very_active"], { message: s.activityLevel.error }),
    selectedWeightGoal: z.enum(["lose", "maintain", "gain"]),
})

const ACTIVITY_LEVELS: ActivityLevel[] = ["sedentary", "light", "moderate", "active", "very_active"];
const WEIGHT_GOALS: WeightGoal[] = ["lose", "maintain", "gain"];

interface Props {
    validateRef: MutableRefObject<(() => Promise<boolean>) | null>
}

export default function Step2Body({validateRef}: Props) {
    const { weight, height, activityLevel, selectedWeightGoal } = useOnboardingStore();
    const set = useOnboardingStore((state) => state.set);

    const { translations } = useTranslation("onboarding");
    const t = translations.onboarding?.step2Body;

    const form = useZodForm(stepSchema, {
        weight: weight ?? undefined,
        height: height ?? undefined,
        activityLevel: activityLevel ?? undefined,
        selectedWeightGoal: selectedWeightGoal ?? undefined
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
                        <FieldLabel>{t?.weight.label}</FieldLabel>
                        <Input
                            id="weight"
                            aria-label="weight"
                            type="number"
                            min={30}
                            max={300}
                            placeholder={t?.weight.placeholder}
                            {...form.register("weight")}
                        />
                        <FieldError errors={[
                            form.formState.errors.weight && {
                                message: ({
                                    [s.weight.errorMin]: t?.weight.errorMin,
                                    [s.weight.errorMax]: t?.weight.errorMax,
                                } as Record<string, string | undefined>)[form.formState.errors.weight.message ?? ''] ?? form.formState.errors.weight.message
                            }
                        ]} />
                    </Field>
                </div>
                <div className="flex flex-col gap-2 mb-3">
                    <Field>
                        <FieldLabel>{t?.height.label}</FieldLabel>
                        <Input
                            id="height"
                            aria-label="height"
                            type="number"
                            min={60}
                            max={260}
                            placeholder={t?.height.placeholder}
                            {...form.register("height")}
                        />
                        <FieldError errors={[
                            form.formState.errors.height && {
                                message: ({
                                    [s.height.errorMin]: t?.height.errorMin,
                                    [s.height.errorMax]: t?.height.errorMax,
                                } as Record<string, string | undefined>)[form.formState.errors.height.message ?? ''] ?? form.formState.errors.height.message
                            }
                        ]} />
                    </Field>
                </div>
                <div className="flex flex-col gap-2 mb-2">
                    <Field>
                        <FieldLabel>{t?.activityLevel.label}</FieldLabel>
                        <div className="flex gap-2">
                            {ACTIVITY_LEVELS.map((value) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => form.setValue("activityLevel", value, { shouldValidate: true })}
                                    className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${
                                        form.watch("activityLevel") === value
                                            ? "bg-primary text-primary-foreground border-primary"
                                            : "border-border text-muted-foreground hover:border-primary"
                                    }`}
                                >
                                    {t?.activityLevel.options[value]}
                                </button>
                            ))}
                        </div>
                        <FieldError errors={[form.formState.errors.activityLevel && { message: t?.activityLevel.error }]} />
                    </Field>
                </div>
                <div className="flex flex-col gap-2">
                    <Field>
                        <FieldLabel>{t?.weightGoal.label}</FieldLabel>
                        <div className="flex gap-2">
                            {WEIGHT_GOALS.map((value) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => form.setValue("selectedWeightGoal", value, { shouldValidate: true })}
                                    className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${
                                        form.watch("selectedWeightGoal") === value
                                            ? "bg-primary text-primary-foreground border-primary"
                                            : "border-border text-muted-foreground hover:border-primary"
                                    }`}
                                >
                                    {t?.weightGoal.options[value]}
                                </button>
                            ))}
                        </div>
                        <FieldError errors={[form.formState.errors.selectedWeightGoal]} />
                    </Field>
                </div>
            </div>
        </div>
    )
}