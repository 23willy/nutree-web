import { useOnboardingStore } from "@/features/user/stores/OnboardingStore";
import { useTranslation } from "@/features/settings/hooks/useTranslation";

import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {Badge} from "@/components/ui/badge";

const STORAGE_OPTIONS = [ "serverSync", "localStorage"] as const;

type StorageOption = (typeof STORAGE_OPTIONS)[number];

const ENABLED_SETTINGS: Record<StorageOption, readonly StorageOption[]> = {
    serverSync: ["localStorage", "serverSync"],
    localStorage: ["localStorage"],
}

export default function StorageChoiceView() {
    const allowServerSync = useOnboardingStore(state => state.allowServerSync);
    const set = useOnboardingStore(state => state.set);

    const { translations } = useTranslation("onboarding");
    const { translations: settings } = useTranslation("settings");

    const t = translations.onboarding?.storageChoice;

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
                <h2 className="text-lg font-semibold">{t?.title}</h2>
                <p className="text-sm text-muted-foreground">{t?.description}</p>
            </div>

            <RadioGroup
            value={allowServerSync ? "serverSync" : "localStorage"}
            onValueChange={(value) => set({ allowServerSync: value === "serverSync" })}
            >
                {STORAGE_OPTIONS.map((value) => (
                    <div key={value} className="flex items-start gap-3">
                        <RadioGroupItem value={value} id={`storage_${value}`} className="mt-0.5">
                        </RadioGroupItem>
                        <div className="flex flex-col gap-1">
                            <Label htmlFor={`storage_${value}`} className="cursor-pointer font-normal text-sm">{t?.options[value].label}</Label>
                            <p className="text-xs text-muted-foreground">{t?.options[value].description}</p>
                            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                {t?.grantsPermissionFor}
                                {ENABLED_SETTINGS[value].map((setting) => (
                                    <Badge key={setting} variant="secondary">{settings.privacy?.[setting]?.title}</Badge>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}
            </RadioGroup>

            <a
                href="/faq?category=privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
                {settings.privacy?.learnMore}
            </a>
        </div>
    )
}