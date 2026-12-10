"use client";

import {z} from "zod";
import {ACTIVITY_LEVELS, ActivityLevel, WEIGHT_GOALS, WeightGoal} from "@/features/user/stores/UserStore";
import {MutableRefObject, useEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {useOnboardingStore} from "@/features/user/stores/OnboardingStore";
import {useZodForm} from "@/hooks/useZodForm";
import {Field, FieldError, FieldLabel} from "@/components/ui/field";
import {useTranslation} from "@/features/settings/hooks/useTranslation";
import onboardingJson from "@/locales/english/onboarding.json";
import {Slider, type SliderProps} from "@/components/ui/slider";
import {useShape} from "@/lib/shape-context";
import {spring} from "@/lib/springs";
import {typeClass} from "@/lib/type-scale";
import {fontWeights} from "@/lib/font-weight";
import {Controller} from "react-hook-form";
import {UnitInput} from "@/components/UnitInput";
import {motion} from "motion/react";
import {Armchair, Bike, Dumbbell, Equal, Flame, Footprints, LucideIcon, TrendingDown, TrendingUp} from "lucide-react";
import {IconSwap, swapEnter} from "@/components/IconSwap";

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

// describes the selected slider step with its icon crossfading in place, so the line never shifts.
function SliderHint<T extends string>({ icons, value, text }: { icons: Record<T, LucideIcon>, value: T, text?: string }) {
    return (
        <p className="-mt-1 flex items-center gap-2 text-xs text-muted-foreground">
            <IconSwap icons={icons} value={value} />
            <motion.span key={text} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={swapEnter}>
                {text}
            </motion.span>
        </p>
    )
}

type Bubble = { x: number, y: number, text: string }

// a slider whose hover bubble is drawn on the page, so the card edge never cuts it off
export function BubbleSlider(props: SliderProps) {
    const shape = useShape();
    const rowRef = useRef<HTMLDivElement>(null);
    const [bubble, setBubble] = useState<Bubble | null>(null);

    const min = props.min ?? 0;
    const max = props.max ?? 100;
    const step = props.step ?? 1;

    function valueAt(clientX: number, box: DOMRect) {
        const share = Math.min(Math.max((clientX - box.left) / box.width, 0), 1);
        return Math.round(share * (max - min) / step) * step + min;
    }

    function showBubble(event: React.PointerEvent) {
        const row = rowRef.current;
        if (!row || event.buttons !== 0) {
            setBubble(null);
            return;
        }
        const box = row.getBoundingClientRect();
        const value = valueAt(event.clientX, box);
        const x = box.left + (value - min) / (max - min) * box.width;
        const text = props.formatValue ? props.formatValue(value) : String(value);
        setBubble({ x: x, y: box.top, text: text });
    }

    return (
        <div ref={rowRef} className="[&_.z-20]:hidden" onPointerMove={showBubble} onPointerLeave={() => setBubble(null)} onPointerDown={() => setBubble(null)}>
            <Slider {...props}></Slider>
            {bubble && createPortal(
                <motion.span
                    className={typeClass("caption") + " pointer-events-none fixed z-50 -translate-x-1/2 whitespace-nowrap bg-foreground px-2 py-1 tabular-nums text-background " + shape.bg}
                    style={{ left: bubble.x, top: bubble.y - 30, fontVariationSettings: fontWeights.normal }}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={spring.fast}
                >
                    {bubble.text}
                </motion.span>,
                document.body
            )}
        </div>
    );
}

interface Props {
    validateRef: MutableRefObject<(() => Promise<boolean>) | null>
}

export default function Step2Body({validateRef}: Props) {
    const { weight, height, heightUnit, weightUnit, activityLevel, selectedWeightGoal } = useOnboardingStore();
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
                                    initialUnit={heightUnit}
                                    onUnitChange={(unit) => set({ heightUnit: unit })}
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
                                    initialUnit={weightUnit}
                                    onUnitChange={(unit) => set({ weightUnit: unit })}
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
                        <BubbleSlider
                            label={t?.weightGoal.label}
                            min={0}
                            max={WEIGHT_GOALS.length - 1}
                            step={1}
                            value={WEIGHT_GOALS.indexOf(weightGoalValue)}
                            onChange={(i) => form.setValue("selectedWeightGoal", WEIGHT_GOALS[i as number], { shouldValidate: true })}
                            formatValue={(i) => t?.weightGoal.options[WEIGHT_GOALS[i]] ?? ""}
                            className="h-9 [--background:var(--card)]"
                        />
                        <SliderHint icons={WEIGHT_GOAL_ICONS} value={weightGoalValue} text={t?.weightGoal.descriptions[weightGoalValue]} />
                    </Field>
                </div>
                <div className="flex flex-col gap-2">
                    <Field>
                        <FieldLabel>{t?.activityLevel.title}</FieldLabel>
                        <BubbleSlider
                            label={t?.activityLevel.label}
                            min={0}
                            max={ACTIVITY_LEVELS.length - 1}
                            step={1}
                            value={ACTIVITY_LEVELS.indexOf(activityLevelValue)}
                            onChange={(i) => form.setValue("activityLevel", ACTIVITY_LEVELS[i as number], { shouldValidate: true })}
                            formatValue={(i) => t?.activityLevel.options[ACTIVITY_LEVELS[i]] ?? ""}
                            className="h-9 [--background:var(--card)]"
                        />
                        <SliderHint icons={ACTIVITY_ICONS} value={activityLevelValue} text={t?.activityLevel.descriptions[activityLevelValue]} />
                    </Field>
                </div>
            </div>
        </div>
    )
}