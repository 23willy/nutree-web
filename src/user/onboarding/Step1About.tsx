"use client";

import {z} from "zod";
import {UserGender} from "@/user/stores/UserStore";
import {MutableRefObject, useEffect} from "react";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";
import {useZodForm} from "@/hooks/useZodForm";
import {Input} from "@/components/ui/input";
import {Field, FieldError, FieldLabel} from "@/components/ui/field";
import {HoverCard, HoverCardContent, HoverCardTrigger} from "@/components/ui/hover-card";
import {Info} from "lucide-react";
import {useTranslation} from "@/core/settings/hooks/useTranslation";
import onboardingJson from "@/locales/english/onboarding.json";

const s = onboardingJson.onboarding.step1About;

const stepSchema = z.object({
    name: z.string().min(1, s.name.error).regex(/^[a-zA-ZÄÖÜäöüß\s'-]+$/, s.name.errorInvalid),
    age: z.coerce.number().min(1, s.age.errorRequired).min(16, s.age.errorMin).max(140, s.age.errorMax),
    gender: z.enum(["male", "female", "other"] as const, { message: s.gender.error })
})

const GENDERS: { value: UserGender, label: string }[] = [
    { value: "male", label: "Male" },
    { value: "female", label: "Female" },
    { value: "other", label: "Other" },
]

interface Props {
    validateRef: MutableRefObject<(() => Promise<boolean>) | null>
}

export default function Step1About({ validateRef }: Props) {
    const { name, age, gender } = useOnboardingStore();
    const set = useOnboardingStore((state) => state.set);

    const { translations } = useTranslation("onboarding");
    const t = translations.onboarding?.step1About;

    const form = useZodForm(stepSchema, {
        name: name ?? "",
        age: age ?? undefined,
        gender: gender ?? undefined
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
                        <FieldLabel>{t?.name.label}</FieldLabel>
                        <Input
                            id="name"
                            aria-label="name"
                            type="text"
                            placeholder={t?.name.placeholder}
                            {...form.register("name")}
                        />
                        <FieldError errors={[
                            form.formState.errors.name && {
                                message: form.formState.errors.name.type === 'invalid_string'
                                    ? t?.name.errorInvalid
                                    : t?.name.error
                            }
                        ]} />
                    </Field>
                </div>
                <div className="flex flex-col gap-2 mb-3">
                    <Field>
                        <FieldLabel>{t?.age.label}</FieldLabel>
                        <Input
                            id="age"
                            aria-label="age"
                            type="number"
                            min={16}
                            max={140}
                            placeholder={t?.age.placeholder}
                            {...form.register("age")}
                        />
                        <FieldError errors={[
                            form.formState.errors.age && {
                                message: ({
                                    [s.age.errorRequired]: t?.age.errorRequired,
                                    [s.age.errorMin]: t?.age.errorMin,
                                    [s.age.errorMax]: t?.age.errorMax,
                                } as Record<string, string | undefined>)[form.formState.errors.age.message ?? ''] ?? form.formState.errors.age.message
                            }
                        ]} />
                    </Field>
                </div>
                <div className="flex flex-col gap-2">
                    <Field>
                        <FieldLabel>
                            <HoverCard openDelay={100}>
                                <HoverCardTrigger asChild>
                                    <span className="inline-flex items-center gap-1.5 cursor-help w-fit">
                                        {t?.gender.label}
                                        <Info size={12} className="text-muted-foreground/60 transition-colors group-hover:text-muted-foreground" />
                                    </span>
                                </HoverCardTrigger>
                                <HoverCardContent align="start" className="w-72">
                                    <p className="text-sm font-medium">Why do we ask?</p>
                                    <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                                        Required for metabolic formulas. Please choose the biological gender closest to your physiological profile.
                                    </p>
                                </HoverCardContent>
                            </HoverCard>
                        </FieldLabel>
                        <div className="flex gap-2">
                            {GENDERS.map((g) => (
                                <button
                                    key={g.value}
                                    type="button"
                                    onClick={() => form.setValue("gender", g.value, { shouldValidate: true })}
                                    className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${
                                        form.watch("gender") === g.value
                                            ? "bg-primary text-primary-foreground border-primary"
                                            : "border-border text-muted-foreground hover:border-primary"
                                    }`}
                                >
                                    {t?.gender.options?.[g.value] ?? g.label}
                                </button>
                            ))}
                        </div>
                        <FieldError errors={[form.formState.errors.gender && { message: t?.gender.error }]} />
                    </Field>
                </div>
            </div>
        </div>
    )
}