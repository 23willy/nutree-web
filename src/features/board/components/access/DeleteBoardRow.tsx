import { Trash2 } from "lucide-react";

import { useTranslation } from "@/features/settings/hooks/useTranslation";

import { Button } from "@/components/ui/button";

import { AccessError, AccessRow } from "./AccessRow";
import { StableLabel } from "./StableLabel";

type Props = {
    busy: boolean;
    pending: boolean;
    armed: boolean;
    error?: string;
    onDelete: () => void;
};

export function DeleteBoardRow({ busy, pending, armed, error, onDelete }: Props) {
    const { t } = useTranslation("boards");

    return (
        <AccessRow icon={<Trash2 className="size-4" />} label={t("access.delete.label")} description={t("access.delete.description")}>
            <div className="flex flex-col items-start gap-1.5">
                <Button
                    size="sm"
                    variant={armed ? "destructive" : "outline"}
                    className={armed ? "h-8" : "h-8 text-destructive hover:text-destructive"}
                    disabled={busy}
                    aria-busy={pending}
                    onClick={onDelete}
                >
                    <StableLabel labels={[t("access.delete.submit"), t("access.delete.confirm")]} active={armed ? 1 : 0} pending={pending} />
                </Button>
                <AccessError error={error} />
            </div>
        </AccessRow>
    );
}
