"use client";

import {z} from "zod";
import {CITIES} from "@/core/maps/types/City";
import {SUPERMARKET_BRANDS} from "@/core/maps/types/SuperMarket";
import {MutableRefObject, useEffect} from "react";
import {useOnboardingStore} from "@/user/stores/OnboardingStore";
import {useZodForm} from "@/hooks/useZodForm";
import {Field, FieldError, FieldLabel} from "@/components/ui/field";
import {useTranslation} from "@/core/settings/hooks/useTranslation";
import onboardingJson from "@/locales/english/onboarding.json";
import {LocationPicker} from "@/core/maps/components/LocationPicker";

const s = onboardingJson.onboarding.step4City;

const cityIds = CITIES.map((c) => c.id) as [string, ...string[]];
const brandIds = SUPERMARKET_BRANDS.map((b) => b.id) as [string, ...string[]];

const stepSchema = z.object({
    cityId: z.enum(cityIds, { message: s.city.error }),
    preferredSupermarketChains: z.array(z.enum(brandIds)),
});

interface Props {
    validateRef: MutableRefObject<(() => Promise<boolean>) | null>
}

export default function Step4City({validateRef}: Props) {
    const { selectedCity, preferredSupermarketChains } = useOnboardingStore();
    const set = useOnboardingStore((state) => state.set);

    const { translations } = useTranslation("onboarding");
    const t = translations.onboarding?.step4City;

    const form = useZodForm(stepSchema, {
        cityId: selectedCity?.id ?? undefined,
        preferredSupermarketChains: preferredSupermarketChains ?? [],
    });

    useEffect(() => {
        validateRef.current = async () => {
            const valid = await form.trigger();
            if (valid) {
                const { cityId, preferredSupermarketChains } = stepSchema.parse(form.getValues());
                set({ selectedCity: CITIES.find((c) => c.id === cityId) ?? null, preferredSupermarketChains });
            }
            return valid;
        }
    }, [validateRef, form, set])

    return (
        <div className="flex flex-col gap-4">
            <Field>
                <FieldLabel>{t?.city.label}</FieldLabel>
                <div className="flex gap-2">
                    {CITIES.map((c) => (
                        <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                                form.setValue("cityId", c.id, { shouldValidate: true })
                                set({ selectedCity: c })
                            }}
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
                <FieldError errors={[form.formState.errors.cityId && { message: t?.city.error }]} />
            </Field>

            <LocationPicker
                city={selectedCity}
                onLocationChange={(coords, radius) => set({ userLocation: coords, radius })}
            />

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
    )
}