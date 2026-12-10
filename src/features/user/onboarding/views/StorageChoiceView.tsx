import { useOnboardingStore } from "@/features/user/stores/OnboardingStore";
import {ExternalLink} from "lucide-react";
import { useTranslation } from "@/features/settings/hooks/useTranslation";

import {Badge} from "@/components/ui/badge";
import {typeClass} from "@/lib/type-scale";
import {fontWeights} from "@/lib/font-weight";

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
    const picked: StorageOption = allowServerSync ? "serverSync" : "localStorage";

    return (
        <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
                <h2 className={typeClass("title")} style={{ fontVariationSettings: fontWeights.semibold }}>{t?.title}</h2>
                <p className="text-sm text-muted-foreground">{t?.description}</p>
            </div>

            <div className="flex flex-col gap-2">
                {STORAGE_OPTIONS.map((value) => {
                    const active = picked === value;
                    const label = t?.options[value].label;
                    return (
                        <button
                            key={value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => set({ allowServerSync: value === "serverSync" })}
                            className={"flex flex-col gap-1 rounded-lg border border-border px-3 py-2.5 text-left transition-[background-color,color] duration-80 " + (active ? "bg-active text-foreground" : "text-muted-foreground hover:bg-hover")}
                        >
                            <span className="inline-grid text-sm">
                                <span className="col-start-1 row-start-1 transition-[font-variation-settings] duration-80" style={{ fontVariationSettings: active ? fontWeights.semibold : fontWeights.normal }}>{label}</span>
                                <span aria-hidden="true" className="invisible col-start-1 row-start-1" style={{ fontVariationSettings: fontWeights.semibold }}>{label}</span>
                            </span>
                            <span className="text-xs text-muted-foreground">{t?.options[value].description}</span>
                            <span className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                {t?.grantsPermissionFor}
                                {ENABLED_SETTINGS[value].map((setting) => (
                                    <Badge key={setting} variant="secondary">{settings.privacy?.[setting]?.title}</Badge>
                                ))}
                            </span>
                        </button>
                    );
                })}
            </div>

            <a
                href="/faq?category=privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-fit items-center gap-1 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
            >
                {settings.privacy?.learnMore}
                <ExternalLink size={12} aria-hidden="true"></ExternalLink>
            </a>
        </div>
    )
}