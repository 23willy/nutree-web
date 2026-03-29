"use client";

import {z} from "zod";
import {CITIES} from "@/core/maps/types/City";
import {SUPERMARKET_BRANDS} from "@/core/maps/types/SuperMarket";
import {MutableRefObject, useEffect} from "react";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";
import {useZodForm} from "@/utils/FormHelper";
import {Field, FieldError, FieldLabel} from "@/components/ui/field";
import {Input} from "@/components/ui/input";
import {useTranslation} from "@/settings/hooks/useTranslation";
import onboardingJson from "@/locales/english/onboarding.json";

const s = onboardingJson.onboarding.step4City;

const cityIds = CITIES.map((c) => c.id) as [string, ...string[]];
const brandIds = SUPERMARKET_BRANDS.map((b) => b.id) as [string, ...string[]];

const stepSchema = z.object({
    cityId: z.enum(cityIds, { message: s.city.error }),
    radius: z.coerce.number().min(1, s.radius.errorMin).max(50, s.radius.errorMax),
    preferredSupermarketChains: z.array(z.enum(brandIds)),
});

interface Props {
    validateRef: MutableRefObject<(() => Promise<boolean>) | null>
}

export default function Step4City({validateRef}: Props) {
    const { selectedCity, radius, preferredSupermarketChains } = useOnboardingStore();
    const set = useOnboardingStore((state) => state.set);

    const { translations } = useTranslation("onboarding");
    const t = translations.onboarding?.step4City;

    const form = useZodForm(stepSchema, {
        cityId: selectedCity?.id ?? undefined,
        radius: radius ?? undefined,
        preferredSupermarketChains: preferredSupermarketChains ?? [],
    });

    useEffect(() => {
        validateRef.current = async () => {
            const valid = await form.trigger();
            if (valid) {
                const { cityId, ...rest } = stepSchema.parse(form.getValues());
                const selectedCity = CITIES.find((c) => c.id === cityId) ?? null;
                set({ ...rest, selectedCity: selectedCity });
            }
            return valid;
        }
    }, [validateRef, form, set])

    return (
        <div>
            <div>
                <div className="flex flex-col gap-2 mb-2">
                    <Field>
                        <FieldLabel>{t?.city.label}</FieldLabel>
                        <div className="flex gap-2">
                            {CITIES.map((c) => (
                                <button
                                    key={c.id}
                                    type="button"
                                    onClick={() => form.setValue("cityId", c.id, { shouldValidate: true })}
                                    className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${
                                        form.watch("cityId") === c.id
                                            ? "bg-primary text-primary-foreground border-primary"
                                            : "border-border text-muted-foreground hover:border-primary"
                                    }`}
                                >
                                    {c.label}
                                </button>
                            ))}
                        </div>
                        <FieldError errors={[form.formState.errors.cityId]} />
                    </Field>
                </div>
                <div className="flex flex-col gap-2 mb-3">
                    <Field>
                        <FieldLabel>{t?.radius.label}</FieldLabel>
                        <Input
                            id="radius"
                            aria-label="radius"
                            type="number"
                            min={1}
                            max={50}
                            placeholder={t?.radius.placeholder}
                            {...form.register("radius")}
                        />
                        <FieldError errors={[form.formState.errors.radius]} />
                    </Field>
                </div>
                <div className="flex flex-col gap-2 mb-2">
                    <Field>
                        <FieldLabel>{t?.supermarkets.label}</FieldLabel>
                        <div className="flex gap-2">
                            {SUPERMARKET_BRANDS.map((g) => (
                                <button
                                    key={g.id}
                                    type="button"
                                    onClick={() => {
                                        const current = form.getValues("preferredSupermarketChains") ?? [];
                                        const next = current.includes(g.id)
                                            ? current.filter((v) => v !== g.id)
                                            : [...current, g.id];
                                        form.setValue("preferredSupermarketChains", next, { shouldValidate: true });
                                    }}
                                    className={`flex-1 py-2 rounded-lg text-sm border transition-colors ${
                                        (form.watch("preferredSupermarketChains") ?? []).includes(g.id)
                                            ? "bg-primary text-primary-foreground border-primary"
                                            : "border-border text-muted-foreground hover:border-primary"
                                    }`}
                                >
                                    {g.label}
                                </button>
                            ))}
                        </div>
                        <FieldError errors={[form.formState.errors.preferredSupermarketChains]} />
                    </Field>
                </div>
            </div>
        </div>
    )
}