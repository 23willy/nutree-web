"use client";

import { useState } from "react";
import { UserPen, KeyRound } from "lucide-react";
import { CommandGroup } from "@/components/ui/command";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAccount } from "@/core/auth/hooks/useAccount";
import { changeNameSchema, changePasswordSchema } from "@/core/auth/auth.schemas";
import { useNotification } from "@/hooks/useNotification";
import { useTranslation } from "@/core/settings/hooks/useTranslation";
import { SettingsControlRow } from "@/core/settings/components/SettingsRow";
import type { AuthUser } from "@/core/auth/stores/AuthStore";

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
                icon={<UserPen className="size-4" />}
                label={t?.name?.title ?? ""}
                description={(t?.name?.description ?? "").replace("%email%", user.email)}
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
                            className="h-8"
                            disabled={savingName || name.trim().length === 0 || name.trim() === user.name}
                            onClick={handleSaveName}
                        >
                            {t?.name?.save}
                        </Button>
                    </div>
                    {nameError && <p className="text-xs text-destructive">{nameError}</p>}
                </div>
            </SettingsControlRow>

            <SettingsControlRow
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
                        className="h-8 self-start"
                        disabled={savingPassword || !currentPassword || !newPassword}
                        onClick={handleChangePassword}
                    >
                        {t?.password?.submit}
                    </Button>
                    {passwordError && <p className="text-xs text-destructive">{passwordError}</p>}
                </div>
            </SettingsControlRow>
        </CommandGroup>
    );
}