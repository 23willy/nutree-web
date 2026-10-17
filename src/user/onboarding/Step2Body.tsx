"use client";

import {z} from "zod";
import {ACTIVITY_LEVELS, WEIGHT_GOALS} from "@/user/stores/UserStore";
import {MutableRefObject, useEffect} from "react";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";
import {useZodForm} from "@/hooks/useZodForm";
import {Field, FieldError, FieldLabel} from "@/components/ui/field";
import {useTranslation} from "@/core/settings/hooks/useTranslation";
import onboardingJson from "@/locales/english/onboarding.json";
import {Slider} from "@/components/ui/slider";
import {Controller} from "react-hook-form";
import {UnitInput} from "@/components/UnitInput";

const s = onboardingJson.onboarding.step2Body;

const stepSchema = z.object({
    weight: z.coerce.number({ error: s.weight.errorMin }).min(30, s.weight.errorMin).max(300, s.weight.errorMax),
    height: z.coerce.number({ error: s.height.errorMin }).min(60, s.height.errorMin).max(260, s.height.errorMax),
    activityLevel: z.enum(ACTIVITY_LEVELS, { message: s.activityLevel.error }),
    selectedWeightGoal: z.enum(WEIGHT_GOALS),
})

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
        activityLevel: activityLevel ?? "moderate",
        selectedWeightGoal: selectedWeightGoal ?? "maintain"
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
                        <FieldLabel htmlFor="height">{t?.height.label}</FieldLabel>
                        <Controller
                            control={form.control}
                            name="height"
                            render={({ field, fieldState }) => (
                                <UnitInput
                                    id="height"
                                    units={["cm", "ftin"]}
                                    value={field.value}
                                    onChange={field.onChange}
                                    onBlur={field.onBlur}
                                    placeholder={t?.height.placeholder}
                                    unitAriaLabel={t?.unitLabel}
                                    invalid={fieldState.invalid}
                                />
                            )}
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
                <div className="flex flex-col gap-2 mb-3">
                    <Field>
                        <FieldLabel htmlFor="weight">{t?.weight.label}</FieldLabel>
                        <Controller
                            control={form.control}
                            name="weight"
                            render={({ field, fieldState }) => (
                                <UnitInput
                                    id="weight"
                                    units={["kg", "lb"]}
                                    value={field.value}
                                    onChange={field.onChange}
                                    onBlur={field.onBlur}
                                    placeholder={t?.weight.placeholder}
                                    unitAriaLabel={t?.unitLabel}
                                    invalid={fieldState.invalid}
                                />
                            )}
                        />
                        <FieldError errors={[
                            form.formState.errors.weight && {
                                message: ({
                                    [s.weight.errorMin]: t?.weight.errorMin,
                                    [s.weight.errorMax]: t?.weight.errorMax,
                                } as Record<string, string | undefined>)[form.formState.errors.weight.message ?? ''] ?? form.formState.errors.weight.message
                            }
                        ]} />
                        <Slider
                            label={t?.weightGoal.label}
                            min={0}
                            max={WEIGHT_GOALS.length - 1}
                            step={1}
                            value={WEIGHT_GOALS.indexOf(form.watch("selectedWeightGoal"))}
                            onChange={(i) => form.setValue("selectedWeightGoal", WEIGHT_GOALS[i as number], { shouldValidate: true })}
                            formatValue={(i) => t?.weightGoal.options[WEIGHT_GOALS[i]] ?? ""}
                            className="h-9"
                        />
                    </Field>
                </div>
                <div className="flex flex-col gap-2 mb-2">
                    <Field>
                        <FieldLabel>{t?.activityLevel.title}</FieldLabel>
                        <Slider
                            label={t?.activityLevel.label}
                            min={0}
                            max={ACTIVITY_LEVELS.length - 1}
                            step={1}
                            value={ACTIVITY_LEVELS.indexOf(form.watch("activityLevel"))}
                            onChange={(i) => form.setValue("activityLevel", ACTIVITY_LEVELS[i as number], { shouldValidate: true })}
                            formatValue={(i) => t?.activityLevel.options[ACTIVITY_LEVELS[i]] ?? ""}
                            className="h-9"
                        />
                    </Field>
                </div>
            </div>
        </div>
    )
}