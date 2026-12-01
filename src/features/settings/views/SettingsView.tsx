"use client";

import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Command, CommandEmpty, CommandInput, CommandList } from "@/components/ui/command";

import { SettingsAccountGroup } from "@/features/settings/components/SettingsAccountGroup";
import { SettingsApiKeysGroup } from "@/features/settings/components/SettingsApiKeysGroup";
import { SettingsAppearanceGroup } from "@/features/settings/components/SettingsAppearanceGroup";
import { SettingsPrivacyGroup } from "@/features/settings/components/SettingsPrivacyGroup";

import { useSettingsStore } from "@/features/settings/stores/SettingsStore";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { useAuthStore } from "@/features/auth/stores/AuthStore";
import {settingsFilter} from "@/features/settings/utils/settingsSearch";

// TODO: allow user to access all data stored locally. -> visual interface to view and delete stored data (local storage, cookies, indexedDB, etc.) and provided API keys.

export function SettingsView() {

    const current = useAuthStore((state) => state.current);

    const open = useSettingsStore(state => state.isSettingsDialogOpened);
    const { setSettingsDialogOpened, setSettingsDialogClosed } = useSettingsStore();

    const { translations } = useTranslation("settings");

    return (
        <Dialog open={open} onOpenChange={(v) => v ? setSettingsDialogOpened() : setSettingsDialogClosed()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{translations.title}</DialogTitle>
                    <DialogDescription className="sr-only">
                        Interface for changing settings and preferences for the application
                    </DialogDescription>
                </DialogHeader>

                <div className="mb-5">
                    <Command filter={settingsFilter}>
                        <CommandInput placeholder={translations.search} />
                        <CommandList className="max-h-[min(30rem,calc(100svh-14rem))] py-1">
                            <CommandEmpty className="py-6 text-center text-sm text-muted-foreground">
                                {translations.noResults}
                            </CommandEmpty>

                            <SettingsAppearanceGroup />

                            {current && <SettingsAccountGroup user={current} />}

                            <SettingsPrivacyGroup />

                            <SettingsApiKeysGroup />
                        </CommandList>
                    </Command>
                </div>
            </DialogContent>
        </Dialog>
    );
}