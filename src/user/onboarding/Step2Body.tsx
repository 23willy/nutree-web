"use client";

import {z} from "zod";
import {ACTIVITY_LEVELS, ActivityLevel, WEIGHT_GOALS, WeightGoal} from "@/user/stores/UserStore";
import {MutableRefObject, useEffect} from "react";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";
import {useZodForm} from "@/hooks/useZodForm";
import {Field, FieldError, FieldLabel} from "@/components/ui/field";
import {useTranslation} from "@/core/settings/hooks/useTranslation";
import onboardingJson from "@/locales/english/onboarding.json";
import {Slider} from "@/components/ui/slider";
import {Controller} from "react-hook-form";
import {UnitInput} from "@/components/UnitInput";
import {motion} from "motion/react";
import {Armchair, Bike, Dumbbell, Equal, Flame, Footprints, LucideIcon, TrendingDown, TrendingUp} from "lucide-react";
import {spring} from "@/lib/springs";

const s = onboardingJson.onboarding.step2Body;

const stepSchema = z.object({
    weight: z.coerce.number({ error: s.weight.errorMin }).min(30, s.weight.errorMin).max(300, s.weight.errorMax),
    height: z.coerce.number({ error: s.height.errorMin }).min(60, s.height.errorMin).max(260, s.height.errorMax),
    activityLevel: z.enum(ACTIVITY_LEVELS, { message: s.activityLevel.error }),
    selectedWeightGoal: z.enum(WEIGHT_GOALS),
})

const ACTIVITY_ICONS: Record<ActivityLevel, LucideIcon> = {
    sedentary: Armchair,
    light: Footprints,
    moderate: Bike,
    active: Dumbbell,
    very_active: Flame,
}

const WEIGHT_GOAL_ICONS: Record<WeightGoal, LucideIcon> = {
    lose: TrendingDown,
    maintain: Equal,
    gain: TrendingUp,
}

const SHOWN = { opacity: 1, scale: 1, filter: "blur(0px)" };
const HIDDEN = { opacity: 0, scale: 0.6, filter: "blur(4px)" };
const enter = { type: "tween", duration: spring.fast.duration, ease: "easeOut" } as const;
const leave = { type: "tween", ...spring.fast.exit, ease: "easeIn" } as const;

// describes the selected slider step: all icons share one grid cell and crossfade, so the line never shifts.
function SliderHint<T extends string>({ icons, value, text }: { icons: Record<T, LucideIcon>, value: T, text?: string }) {
    return (
        <p className="-mt-1 flex items-center gap-2 text-xs text-muted-foreground">
            <span className="grid size-4 shrink-0">
                {(Object.entries(icons) as [T, LucideIcon][]).map(([key, Icon]) => (
                    <motion.span
                        key={key}
                        className="col-start-1 row-start-1 flex"
                        initial={false}
                        animate={key === value ? SHOWN : HIDDEN}
                        transition={key === value ? enter : leave}
                    >
                        <Icon size={16} />
                    </motion.span>
                ))}
            </span>
            <motion.span key={text} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={enter}>
                {text}
            </motion.span>
        </p>
    )
}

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
    const activityLevelValue = form.watch("activityLevel");
    const weightGoalValue = form.watch("selectedWeightGoal");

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
            <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-2">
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
                <div className="flex flex-col gap-2">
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
                            value={WEIGHT_GOALS.indexOf(weightGoalValue)}
                            onChange={(i) => form.setValue("selectedWeightGoal", WEIGHT_GOALS[i as number], { shouldValidate: true })}
                            formatValue={(i) => t?.weightGoal.options[WEIGHT_GOALS[i]] ?? ""}
                            className="h-9"
                        />
                        <SliderHint icons={WEIGHT_GOAL_ICONS} value={weightGoalValue} text={t?.weightGoal.descriptions[weightGoalValue]} />
                    </Field>
                </div>
                <div className="flex flex-col gap-2">
                    <Field>
                        <FieldLabel>{t?.activityLevel.title}</FieldLabel>
                        <Slider
                            label={t?.activityLevel.label}
                            min={0}
                            max={ACTIVITY_LEVELS.length - 1}
                            step={1}
                            value={ACTIVITY_LEVELS.indexOf(activityLevelValue)}
                            onChange={(i) => form.setValue("activityLevel", ACTIVITY_LEVELS[i as number], { shouldValidate: true })}
                            formatValue={(i) => t?.activityLevel.options[ACTIVITY_LEVELS[i]] ?? ""}
                            className="h-9"
                        />
                        <SliderHint icons={ACTIVITY_ICONS} value={activityLevelValue} text={t?.activityLevel.descriptions[activityLevelValue]} />
                    </Field>
                </div>
            </div>
        </div>
    )
}