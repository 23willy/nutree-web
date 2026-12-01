import { ShieldCheck } from "lucide-react";

import { useTranslation } from "@/features/settings/hooks/useTranslation";

import { BoardRole } from "@/features/board/types";

import { Button } from "@/components/ui/button";

import { AccessError, AccessRow } from "./AccessRow";
import { StableLabel } from "./StableLabel";

type Props = {
    role: BoardRole;
    busy: boolean;
    pending: boolean;
    armed: boolean;
    error?: string;
    onLeave: () => void;
};

export function YourAccessRow({ role, busy, pending, armed, error, onLeave }: Props) {
    const { t } = useTranslation("boards");

    const description = t("access.self.description", { role: t(`access.roles.${role}`) });

    return (
        <AccessRow icon={<ShieldCheck className="size-4" />} label={t("access.self.label")} description={description}>
            <div className="flex flex-col items-start gap-1.5">
                <Button size="sm" variant={armed ? "destructive" : "outline"} className="h-8" disabled={busy} aria-busy={pending} onClick={onLeave}>
                    <StableLabel labels={[t("access.self.leave"), t("access.self.confirmLeave")]} active={armed ? 1 : 0} pending={pending} />
                </Button>
                <AccessError error={error} />
            </div>
        </AccessRow>
    );
}
