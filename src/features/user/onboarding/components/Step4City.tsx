"use client";

import {z} from "zod";
import {CITIES} from "@/features/map/types/city";
import {SUPERMARKET_BRANDS} from "@/features/map/types/supermarket";
import {MutableRefObject, useEffect} from "react";
import {useOnboardingStore} from "@/features/user/stores/OnboardingStore";
import {useZodForm} from "@/hooks/useZodForm";
import {Field, FieldError, FieldLabel} from "@/components/ui/field";
import {useTranslation} from "@/features/settings/hooks/useTranslation";
import onboardingJson from "@/locales/english/onboarding.json";
import {LocationPicker} from "@/features/map/components/LocationPicker";
import {ChoiceRow} from "@/components/ChoiceRow";
import {BubbleSlider} from "@/features/user/onboarding/components/Step2Body";
import {UnitInput} from "@/components/UnitInput";
import {Controller} from "react-hook-form";
import {MAX_SERVINGS} from "@/features/user/stores/UserStore";

const s = onboardingJson.onboarding.step4City;

const cityIds = CITIES.map((c) => c.id) as [string, ...string[]];
const brandIds = SUPERMARKET_BRANDS.map((b) => b.id) as [string, ...string[]];
const CITY_LABELS = Object.fromEntries(CITIES.map((c) => [c.id, c.label]));
const BRAND_LABELS = Object.fromEntries(SUPERMARKET_BRANDS.map((b) => [b.id, b.label]));
const BLOCKED_CITY_IDS = CITIES.filter((c) => c.comingSoon).map((c) => c.id);

const stepSchema = z.object({
    cityId: z.enum(cityIds, { message: s.city.error }),
    preferredSupermarketChains: z.array(z.enum(brandIds)),
    servings: z.number().int().min(1).max(MAX_SERVINGS),
    weeklyBudget: z.coerce.number({ error: s.weeklyBudget.errorRequired }).min(1, s.weeklyBudget.errorRequired).min(10, s.weeklyBudget.errorMin).max(10000, s.weeklyBudget.errorMax),
});

interface Props {
    validateRef: MutableRefObject<(() => Promise<boolean>) | null>
}

export default function Step4City({validateRef}: Props) {
    const { selectedCity, userLocation, radius, preferredSupermarketChains, servings, weeklyBudget } = useOnboardingStore();
    const set = useOnboardingStore((state) => state.set);

    const { translations } = useTranslation("onboarding");
    const t = translations.onboarding?.step4City;

    const form = useZodForm(stepSchema, {
        cityId: selectedCity?.id ?? undefined,
        preferredSupermarketChains: preferredSupermarketChains ?? [],
        servings: servings ?? 1,
        weeklyBudget: weeklyBudget ?? undefined,
    });

    useEffect(() => {
        validateRef.current = async () => {
            const valid = await form.trigger();
            if (valid) {
                const { cityId, ...rest } = stepSchema.parse(form.getValues());
                set({ selectedCity: CITIES.find((c) => c.id === cityId) ?? null, ...rest });
            }
            return valid;
        }
    }, [validateRef, form, set])

    return (
        <div className="flex flex-col gap-4">
            <Field>
                <FieldLabel>{t?.city.label}</FieldLabel>
                <ChoiceRow
                    options={cityIds}
                    labels={CITY_LABELS}
                    blocked={BLOCKED_CITY_IDS}
                    blockedTag={t?.city.soon}
                    selected={form.watch("cityId") ? [form.watch("cityId")] : []}
                    onChange={(next) => {
                        form.setValue("cityId", next[0], { shouldValidate: true })
                        set({ selectedCity: CITIES.find((c) => c.id === next[0]) ?? null })
                    }}
                />
                <FieldError errors={[form.formState.errors.cityId && { message: t?.city.error }]} />
            </Field>

            <LocationPicker
                city={selectedCity}
                initialCoords={userLocation}
                initialRadius={radius}
                onLocationChange={(coords, radius) => set({ userLocation: coords, radius })}
            />

            <Field>
                <FieldLabel>{t?.supermarkets.label}</FieldLabel>
                <ChoiceRow
                    multiple
                    options={brandIds}
                    labels={BRAND_LABELS}
                    selected={form.watch("preferredSupermarketChains") ?? []}
                    onChange={(next) => form.setValue("preferredSupermarketChains", next, { shouldValidate: true })}
                />
                <FieldError errors={[form.formState.errors.preferredSupermarketChains]} />
            </Field>

            <Field>
                <FieldLabel>{t?.servings.title}</FieldLabel>
                <BubbleSlider
                    label={t?.servings.label}
                    min={1}
                    max={MAX_SERVINGS}
                    step={1}
                    value={form.watch("servings")}
                    onChange={(v) => form.setValue("servings", v as number, { shouldValidate: true })}
                    formatValue={(v) => v === MAX_SERVINGS ? `${v}+` : String(v)}
                    className="h-9 [--background:var(--card)]"
                />
            </Field>

            <Field>
                <FieldLabel htmlFor="weeklyBudget">{t?.weeklyBudget.label}</FieldLabel>
                <Controller
                    control={form.control}
                    name="weeklyBudget"
                    render={({ field, fieldState }) => (
                        <UnitInput
                            id="weeklyBudget"
                            units={["eur"]}
                            value={field.value}
                            onChange={field.onChange}
                            onBlur={field.onBlur}
                            placeholder={t?.weeklyBudget.placeholder}
                            invalid={fieldState.invalid}
                        ></UnitInput>
                    )}
                ></Controller>
                <FieldError errors={[
                    form.formState.errors.weeklyBudget && {
                        message: ({
                            [s.weeklyBudget.errorRequired]: t?.weeklyBudget.errorRequired,
                            [s.weeklyBudget.errorMin]: t?.weeklyBudget.errorMin,
                            [s.weeklyBudget.errorMax]: t?.weeklyBudget.errorMax,
                        } as Record<string, string | undefined>)[form.formState.errors.weeklyBudget.message ?? ''] ?? form.formState.errors.weeklyBudget.message
                    }
                ]} />
            </Field>
        </div>
    )
}