"use client";

import {z} from "zod";
import {UserGender} from "@/user/stores/UserStore";
import {MutableRefObject, useEffect} from "react";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";
import {useZodForm} from "@/utils/FormHelper";
import {Input} from "@/components/ui/input";
import {Field, FieldError, FieldLabel} from "@/components/ui/field";
import {HoverCard, HoverCardContent, HoverCardTrigger} from "@/components/ui/hover-card";
import {Info} from "lucide-react";

const stepSchema = z.object({
    name: z.string().min(1),
    age: z.number().min(16).max(140),
    gender: z.enum(["male", "female"] as const)
})

const GENDERS: { value: UserGender, label: string }[] = [
    { value: "male", label: "Male" },
    { value: "female", label: "Female" },
]

interface Props {
    validateRef: MutableRefObject<(() => Promise<boolean>) | null>
    // ref to access the stepper from the step
}

export default function Step1About({ validateRef }: Props) {
    const { name, age, gender } = useOnboardingStore();
    const set = useOnboardingStore((state) => state.set);

    const form = useZodForm(stepSchema, {
        name: name ?? "",
        age: age ?? undefined,
        gender: gender ?? undefined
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
                        <FieldLabel>Name</FieldLabel>
                        <Input
                            id="name"
                            aria-label="name"
                            type="text"
                            placeholder="Enter your name..."
                            {...form.register("name")}
                        ></Input>
                        <FieldError errors={[form.formState.errors.name]}></FieldError>
                    </Field>
                </div>
                <div className="flex flex-col gap-2 mb-3">
                    <Field>
                        <FieldLabel>Age</FieldLabel>
                        <Input
                            id="age"
                            aria-label="age"
                            type="number"
                            min={16}
                            max={140}
                            placeholder="Enter your age..."
                            {...form.register("age")}
                        ></Input>
                        <FieldError errors={[form.formState.errors.age]}></FieldError>
                    </Field>
                </div>
                <div className="flex flex-col gap-2">
                    <Field>
                        <FieldLabel>
                            <HoverCard openDelay={100}>
                                <HoverCardTrigger asChild>
                                    <span className="inline-flex items-center gap-1.5 cursor-help w-fit">
                                        Gender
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
                                    {g.label}
                                </button>
                            ))}
                        </div>
                        <FieldError errors={[form.formState.errors.gender]}></FieldError>
                    </Field>
                </div>
            </div>
        </div>
    )
}