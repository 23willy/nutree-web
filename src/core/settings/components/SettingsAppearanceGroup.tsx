"use client";

import { useState } from "react";
import { MoonStar, Sun } from "lucide-react";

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
    SelectValue,
} from "@/components/ui/select";

import { getIconElementType } from "@/components/Icon";
import { InteractiveIcon } from "@/components/InteractiveIcon";
import { SettingsControlRow } from "@/core/settings/components/SettingsRow";
import { useDisplayMode } from "@/core/settings/hooks/useDisplayMode";
import { useTranslation } from "@/core/settings/hooks/useTranslation";
import { settingsSearchTerm } from "@/core/settings/utils/settingsSearch";
import {
    getEffectiveDisplayModeBool,
    LANGUAGE_OPTIONS,
    useSettingsStore,
} from "@/core/settings/stores/SettingsStore";

const languageStartIcon = getIconElementType("globe");
const languageEndIcon = getIconElementType("globe-editing");

export function SettingsAppearanceGroup() {
    const selectedDisplayMode = useSettingsStore((state) => state.selectedDisplayMode);
    const { setDisplayMode } = useDisplayMode();

    const selectedLanguage = useSettingsStore((state) => state.selectedLanguage);
    const setSelectedLanguage = useSettingsStore((state) => state.setSelectedLanguage);

    const [languageSelectOpen, setLanguageSelectOpen] = useState(false);

    const { translations } = useTranslation("settings");
    const t = translations.appearance;

    return (
        <CommandGroup heading={t?.title}>
            <SettingsControlRow
                group={t?.title ?? ""}
                keywords={settingsSearchTerm("appearance.displayMode", "light", "dark", t?.displayMode?.light, t?.displayMode?.dark)}
                icon={
                    <InteractiveIcon
                        startIcon={Sun}
                        endIcon={MoonStar}
                        displayedState={getEffectiveDisplayModeBool(selectedDisplayMode)}
                    />
                }
                label={t?.displayMode?.title ?? ""}
                description={t?.displayMode?.description ?? ""}
            >
                <RadioGroup
                    value={selectedDisplayMode}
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
                icon={
                    <InteractiveIcon
                        easing="smooth"
                        startIcon={languageStartIcon}
                        endIcon={languageEndIcon}
                        displayedState={languageSelectOpen}
                    />
                }
                label={t?.language?.title ?? ""}
                description={t?.language?.description ?? ""}
            >
                <Select
                    value={selectedLanguage}
                    onOpenChange={setLanguageSelectOpen}
                    open={languageSelectOpen}
                    onValueChange={setSelectedLanguage}
                >
                    <SelectTrigger className="h-8 text-sm">
                        <SelectValue>
                            {LANGUAGE_OPTIONS.find((l) => l.value === selectedLanguage)?.label || t?.language?.placeholder}
                        </SelectValue>
                    </SelectTrigger>
                    <SelectContent position="popper">
                        <SelectGroup>
                            <SelectLabel>{t?.language?.menuTitle}</SelectLabel>
                            {LANGUAGE_OPTIONS.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectGroup>
                    </SelectContent>
                </Select>
            </SettingsControlRow>
        </CommandGroup>
    );
}