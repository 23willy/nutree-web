import { ReactNode } from "react";

import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { SettingsIconBox, SettingsRowDescription, SettingsRowLabel } from "@/features/settings/components/SettingsRow";

// settings control row layout without the command palette item
export function AccessRow({ icon, label, description, children }: { icon: ReactNode; label: string; description?: ReactNode; children: ReactNode }) {
    return (
        <div className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5">
            <SettingsIconBox className="mt-0.5">
                {icon}
            </SettingsIconBox>

            <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                <div className="flex flex-col">
                    <SettingsRowLabel>{label}</SettingsRowLabel>
                    {description && <SettingsRowDescription>{description}</SettingsRowDescription>}
                </div>
                {children}
            </div>
        </div>
    );
}

export function AccessError({ error }: { error?: string }) {
    const { rt } = useTranslation("feedback");

    if (!error) {
        return null;
    }

    return <p className="text-xs text-destructive">{rt(error)}</p>;
}
