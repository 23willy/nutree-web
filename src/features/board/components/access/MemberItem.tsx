import { Loader2, Trash2 } from "lucide-react";

import { useTranslation } from "@/features/settings/hooks/useTranslation";

import { AssignableRole } from "@/features/board/types";
import { initials } from "@/features/board/utils/initials";
import { memberName } from "@/features/board/utils/memberName";
import { MemberSummary } from "@/features/board/types";
import { userColorFromId } from "@/features/board/utils/userColor";

import { Button } from "@/components/ui/button";

import { AccessError } from "./AccessRow";
import { RoleSelect } from "./RoleSelect";

type Props = {
    member: MemberSummary;
    isSelf: boolean;
    canManage: boolean;
    busy: boolean;
    pending: boolean;
    armed: boolean;
    error?: string;
    onRoleChange: (role: AssignableRole) => void;
    onRemove: () => void;
};

export function MemberItem({ member, isSelf, canManage, busy, pending, armed, error, onRoleChange, onRemove }: Props) {
    const { t } = useTranslation("boards");

    const name = memberName(member);
    const label = name || t("access.members.unknown");
    const removeLabel = armed ? t("access.members.confirmRemove") : t("access.members.remove");

    return (
        <li className="-mx-2 flex flex-col gap-1 rounded-md px-2 py-1 transition-colors hover:bg-accent/40">
            <div className="flex items-center gap-2.5">
                <span
                    aria-hidden="true"
                    className="flex size-6 shrink-0 select-none items-center justify-center rounded-full text-[10px] font-semibold text-white"
                    style={{ background: name ? userColorFromId(member.userId) : "var(--muted-foreground)" }}
                >
                    {name ? initials(name) : "?"}
                </span>

                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-foreground/90">{label}</p>
                    {member.name && member.email && <p className="truncate text-xs text-foreground/40">{member.email}</p>}
                </div>

                {canManage && member.role !== "owner" ? (
                    <>
                        <RoleSelect value={member.role} onChange={onRoleChange} disabled={busy} label={t("access.roleLabel")} />
                        <Button
                            size="icon"
                            variant={armed ? "destructive" : "ghost"}
                            className="size-8 shrink-0"
                            aria-label={removeLabel}
                            title={removeLabel}
                            disabled={busy}
                            onClick={onRemove}
                        >
                            {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" strokeWidth={1.5} />}
                        </Button>
                    </>
                ) : (
                    <>
                        <span className="min-w-32 shrink-0 px-3 text-xs text-foreground/50">
                            {t(`access.roles.${member.role}`)}
                            {isSelf && ` ${t("access.members.you")}`}
                        </span>
                        {canManage && <span className="size-8 shrink-0" aria-hidden="true" />}
                    </>
                )}
            </div>
            {error && <div className="pl-8.5"><AccessError error={error} /></div>}
        </li>
    );
}
