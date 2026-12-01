import { Loader2, Mail, Trash2 } from "lucide-react";

import { useTranslation } from "@/features/settings/hooks/useTranslation";

import { InviteRecord } from "@/features/board/types";

import { Button } from "@/components/ui/button";

import { AccessError } from "./AccessRow";

type Props = {
    invite: InviteRecord;
    busy: boolean;
    pending: boolean;
    armed: boolean;
    error?: string;
    onRevoke: () => void;
};

// pending invite row
export function InviteItem({ invite, busy, pending, armed, error, onRevoke }: Props) {
    const { t } = useTranslation("boards");

    const revokeLabel = armed ? t("access.members.confirmRevoke") : t("access.members.revoke");

    return (
        <li className="-mx-2 flex flex-col gap-1 rounded-md px-2 py-1 transition-colors hover:bg-accent/40">
            <div className="flex items-center gap-2.5">
                <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center rounded-full bg-foreground/10 text-foreground/50">
                    <Mail className="size-3" strokeWidth={1.5} />
                </span>

                <p className="min-w-0 flex-1 truncate text-sm text-foreground/60">{invite.email}</p>

                <span className="min-w-32 shrink-0 px-3 text-xs text-foreground/50">
                    {t("access.members.invited")} · {t(`access.roles.${invite.role}`)}
                </span>

                <Button
                    size="icon"
                    variant={armed ? "destructive" : "ghost"}
                    className="size-8 shrink-0"
                    aria-label={revokeLabel}
                    title={revokeLabel}
                    disabled={busy}
                    onClick={onRevoke}
                >
                    {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" strokeWidth={1.5} />}
                </Button>
            </div>
            {error && <div className="pl-8.5"><AccessError error={error} /></div>}
        </li>
    );
}
