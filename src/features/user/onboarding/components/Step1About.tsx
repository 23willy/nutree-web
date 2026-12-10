"use client";

import {z} from "zod";
import {UserGender} from "@/features/user/stores/UserStore";
import {MutableRefObject, useEffect} from "react";
import {useOnboardingStore} from "@/features/user/stores/OnboardingStore";
import {useZodForm} from "@/hooks/useZodForm";
import {Input} from "@/components/ui/input";
import {Field, FieldError, FieldLabel} from "@/components/ui/field";
import {useTranslation} from "@/features/settings/hooks/useTranslation";
import onboardingJson from "@/locales/english/onboarding.json";
import {changeNameSchema} from "@/features/auth/auth.schemas";
import {ChoiceRow} from "@/components/ChoiceRow";

const s = onboardingJson.onboarding.step1About;

const stepSchema = z.object({
    name: changeNameSchema.shape.name,
    age: z.coerce.number({ error: s.age.errorRequired }).min(1, s.age.errorRequired).int(s.age.errorMax).min(16, s.age.errorMin).max(140, s.age.errorMax),
    gender: z.enum(["male", "female", "other"] as const, { message: s.gender.error })
})

const GENDERS: UserGender[] = ["male", "female", "other"];

interface Props {
    validateRef: MutableRefObject<(() => Promise<boolean>) | null>
    accountName: string
}

export default function Step1About({ validateRef, accountName }: Props) {
    const { name, age, gender } = useOnboardingStore();
    const set = useOnboardingStore((state) => state.set);

    const { translations } = useTranslation("onboarding");
    const t = translations.onboarding?.step1About;

    const form = useZodForm(stepSchema, {
        name: name ?? accountName,
        age: age ?? undefined,
        gender: gender ?? undefined
    });
    const selectedGender = form.watch("gender");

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
                        <FieldLabel htmlFor="name">{t?.name.label}</FieldLabel>
                        <Input
                            id="name"
                            type="text"
                            placeholder={t?.name.placeholder}
                            aria-invalid={!!form.formState.errors.name}
                            {...form.register("name")}
                        />
                        <FieldError errors={[
                            form.formState.errors.name && {
                                message: form.formState.errors.name.type === 'too_big'
                                    ? t?.name.errorMax
                                    : t?.name.error
                            }
                        ]} />
                    </Field>
                </div>
                <div className="flex flex-col gap-2">
                    <Field>
                        <FieldLabel htmlFor="age">{t?.age.label}</FieldLabel>
                        <Input
                            id="age"
                            type="text"
                            inputMode="numeric"
                            placeholder={t?.age.placeholder}
                            aria-invalid={!!form.formState.errors.age}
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
                        <FieldLabel>{t?.gender.label}</FieldLabel>
                        <ChoiceRow
                            options={GENDERS}
                            labels={t?.gender.options}
                            selected={selectedGender ? [selectedGender] : []}
                            onChange={(next) => form.setValue("gender", next[0], { shouldValidate: true })}
                        />
                        <FieldError errors={[form.formState.errors.gender && { message: t?.gender.error }]} />
                    </Field>
                </div>
                <div className="flex flex-col gap-2 rounded-lg bg-muted/50 p-4">
                    <p className="text-xs font-medium text-foreground">{t?.gender.why.title}</p>
                    <p className="text-xs text-muted-foreground">{t?.gender.why.body}</p>
                </div>
            </div>
        </div>
    )
}