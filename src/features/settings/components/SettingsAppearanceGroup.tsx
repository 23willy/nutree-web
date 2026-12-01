"use client";

import {Globe, SunMoon} from "lucide-react";

import { CommandGroup } from "@/components/ui/command";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
} from "@/components/ui/select";

import { SettingsControlRow } from "@/features/settings/components/SettingsRow";
import { useDisplayMode } from "@/features/settings/hooks/useDisplayMode";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { settingsSearchTerm } from "@/features/settings/utils/settingsSearch";
import { LANGUAGE_OPTIONS, useSettingsStore } from "@/features/settings/stores/SettingsStore";
import { isLanguagePreference } from "@/locales/registry";

export function SettingsAppearanceGroup() {
    const { resolvedTheme, setDisplayMode } = useDisplayMode();

    const selectedLanguage = useSettingsStore((state) => state.selectedLanguage);
    const setSelectedLanguage = useSettingsStore((state) => state.setSelectedLanguage);

    const { translations } = useTranslation("settings");
    const t = translations.appearance;

    return (
        <CommandGroup heading={t?.title}>
            <SettingsControlRow
                group={t?.title ?? ""}
                keywords={settingsSearchTerm("appearance.displayMode", "light", "dark", t?.displayMode?.light, t?.displayMode?.dark)}
                icon={<SunMoon className="size-4"></SunMoon>}
                label={t?.displayMode?.title ?? ""}
                description={t?.displayMode?.description ?? ""}
            >
                <RadioGroup
                    value={resolvedTheme}
                    onValueChange={(value) => {
                        if (value === "light" || value === "dark") {
                            try {
                                setDisplayMode(value);
                            } catch (error) {
                                console.error("[SettingsDialog] Error setting display mode store:", error);
                            }
                        }
                    }}
                    className="flex gap-4"
                >
                    <div className="flex items-center gap-1.5">
                        <RadioGroupItem value="light" id="displaymode_light" />
                        <Label htmlFor="displaymode_light" className="cursor-pointer font-normal text-sm">{t?.displayMode?.light}</Label>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <RadioGroupItem value="dark" id="displaymode_dark" />
                        <Label htmlFor="displaymode_dark" className="cursor-pointer font-normal text-sm">{t?.displayMode?.dark}</Label>
                    </div>
                </RadioGroup>
            </SettingsControlRow>

            <SettingsControlRow
                group={t?.title ?? ""}
                keywords={settingsSearchTerm("appearance.language", ...LANGUAGE_OPTIONS.flatMap((option) => [option.value, option.label]))}
                icon={<Globe className="size-4"></Globe>}
                label={t?.language?.title ?? ""}
                description={t?.language?.description ?? ""}
            >
                <Select
                    value={selectedLanguage}
                    onValueChange={(value) => {
                        if (isLanguagePreference(value)) {
                            setSelectedLanguage(value);
                        }
                    }}
                    size={"compact"}
                >
                    <SelectTrigger placeholder={t?.language?.placeholder}>
                    </SelectTrigger>
                    <SelectContent>
                        <SelectGroup>
                            <SelectLabel>{t?.language?.menuTitle}</SelectLabel>
                            {LANGUAGE_OPTIONS.map((option, index) => (
                                <SelectItem key={option.value} index={index} value={option.value}>
                                    {option.value === "Default" ? t?.language?.default : option.label}
                                </SelectItem>
                            ))}
                        </SelectGroup>
                    </SelectContent>
                </Select>
            </SettingsControlRow>
        </CommandGroup>
    );
}