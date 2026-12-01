"use client";

import { useState } from "react";
import { UserPen, KeyRound, Loader2 } from "lucide-react";
import { CommandGroup } from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/features/auth/hooks/useAccount";
import { changeNameSchema, changePasswordSchema } from "@/features/auth/auth.schemas";
import { useNotification } from "@/hooks/useNotification";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { interpolate } from "@/locales/registry";
import { SettingsControlRow } from "@/features/settings/components/SettingsRow";
import { settingsSearchTerm } from "@/features/settings/utils/settingsSearch";
import type { AuthUser } from "@/features/auth/stores/AuthStore";

export function SettingsAccountGroup({ user }: { user: AuthUser }) {
    const { updateName, updatePassword } = useAccount();
    const { settingSavedNotification, errorNotification } = useNotification();
    const { translations } = useTranslation("settings");
    const { rt } = useTranslation("feedback");
    const t = translations.account;

    const [name, setName] = useState(user.name);
    const [nameError, setNameError] = useState<string | null>(null);
    const [savingName, setSavingName] = useState(false);

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [passwordError, setPasswordError] = useState<string | null>(null);
    const [savingPassword, setSavingPassword] = useState(false);

    const handleSaveName = async () => {
        const parsed = changeNameSchema.safeParse({ name });
        if (!parsed.success) {
            setNameError(parsed.error.issues[0].message);
            return;
        }
        setNameError(null);
        setSavingName(true);
        try {
            await updateName(parsed.data.name);
            setName(parsed.data.name);
            settingSavedNotification(t?.name?.saved ?? "");
        } catch (error: unknown) {
            errorNotification(rt(error instanceof Error ? error.message : "auth.unknown"));
        } finally {
            setSavingName(false);
        }
    };

    const handleChangePassword = async () => {
        const parsed = changePasswordSchema.safeParse({ currentPassword, newPassword });
        if (!parsed.success) {
            setPasswordError(parsed.error.issues[0].message);
            return;
        }
        setPasswordError(null);
        setSavingPassword(true);
        try {
            await updatePassword(parsed.data.currentPassword, parsed.data.newPassword);
            setCurrentPassword("");
            setNewPassword("");
            settingSavedNotification(t?.password?.saved ?? "");
        } catch (error: unknown) {
            setPasswordError(rt(error instanceof Error ? error.message : "auth.unknown"));
        } finally {
            setSavingPassword(false);
        }
    };

    return (
        <CommandGroup heading={t?.title}>
            <SettingsControlRow
                group={t?.title ?? ""}
                keywords={settingsSearchTerm("account.name", "display")}
                icon={<UserPen className="size-4" />}
                label={t?.name?.title ?? ""}
                description={interpolate(t?.name?.description ?? "", { email: user.email })}
            >
                <div className="flex flex-col gap-1.5">
                    <div className="flex gap-2">
                        <Input
                            aria-label={t?.name?.title ?? "Display name"}
                            className="h-8 flex-1 text-sm"
                            placeholder={t?.name?.placeholder}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                        />
                        <Button
                            size="sm"
                            className="relative h-8 aria-disabled:opacity-50 aria-disabled:cursor-not-allowed"
                            disabled={name.trim().length === 0 || name.trim() === user.name}
                            aria-disabled={savingName}
                            aria-busy={savingName}
                            onClick={() => {
                                if (savingName) return;
                                handleSaveName();
                            }}
                        >
                            {/* Ghost sizer: locks the width to the widest state (label + gap +
                                spinner) so the button never resizes. */}
                            <span className="invisible flex items-center gap-2" aria-hidden="true">
                                {t?.name?.save}
                                <Loader2 className="size-3" />
                            </span>
                            <span className="absolute inset-0 flex items-center justify-center gap-2">
                                {t?.name?.save}
                                {savingName && <Loader2 className="size-3 animate-spin" aria-hidden="true" />}
                            </span>
                        </Button>
                    </div>
                    {nameError && <p className="text-xs text-destructive">{nameError}</p>}
                </div>
            </SettingsControlRow>

            <SettingsControlRow
                group={t?.title ?? ""}
                keywords={settingsSearchTerm("account.password")}
                icon={<KeyRound className="size-4" />}
                label={t?.password?.title ?? ""}
                description={t?.password?.description ?? ""}
            >
                <div className="flex flex-col gap-2">
                    <Input
                        aria-label={t?.password?.currentPlaceholder ?? "Current password"}
                        type="password"
                        className="h-8 text-sm"
                        placeholder={t?.password?.currentPlaceholder}
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                    />
                    <Input
                        aria-label={t?.password?.newPlaceholder ?? "New password"}
                        type="password"
                        className="h-8 text-sm"
                        placeholder={t?.password?.newPlaceholder}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                    />
                    <Button
                        size="sm"
                        className="relative h-8 self-start aria-disabled:opacity-50 aria-disabled:cursor-not-allowed"
                        disabled={!currentPassword || !newPassword}
                        aria-disabled={savingPassword}
                        aria-busy={savingPassword}
                        onClick={() => {
                            if (savingPassword) return;
                            handleChangePassword();
                        }}
                    >
                        {/* Ghost sizer: locks the width to the widest state (label + gap +
                            spinner) so the button never resizes. */}
                        <span className="invisible flex items-center gap-2" aria-hidden="true">
                            {t?.password?.submit}
                            <Loader2 className="size-3" />
                        </span>
                        <span className="absolute inset-0 flex items-center justify-center gap-2">
                            {t?.password?.submit}
                            {savingPassword && <Loader2 className="size-3 animate-spin" aria-hidden="true" />}
                        </span>
                    </Button>
                    {passwordError && <p className="text-xs text-destructive">{passwordError}</p>}
                </div>
            </SettingsControlRow>
        </CommandGroup>
    );
}