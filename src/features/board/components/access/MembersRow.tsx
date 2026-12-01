import { Loader2, Users } from "lucide-react";

import { useTranslation } from "@/features/settings/hooks/useTranslation";

import { BoardStatus } from "@/features/board/stores/BoardStore";
import { AssignableRole, InviteRecord, MAX_MEMBERS, MemberSummary } from "@/features/board/types";

import { Button } from "@/components/ui/button";

import { AccessRow } from "./AccessRow";
import { InviteItem } from "./InviteItem";
import { MemberItem } from "./MemberItem";

type Props = {
    members: MemberSummary[];
    invites: InviteRecord[];
    status: BoardStatus;
    loadError: string | null;
    selfId: string;
    canManage: boolean;
    pending: string | null;
    armed: string | null;
    errors: Record<string, string>;
    onReload: () => void;
    onRoleChange: (member: MemberSummary, role: AssignableRole) => void;
    onRemove: (member: MemberSummary) => void;
    onRevoke: (invite: InviteRecord) => void;
};

export function MembersRow({ members, invites, status, loadError, selfId, canManage, pending, armed, errors, onReload, onRoleChange, onRemove, onRevoke }: Props) {
    const { t } = useTranslation("boards");
    const { rt } = useTranslation("feedback");

    const loading = (status === "idle" || status === "loading") && members.length === 0;
    const refreshing = status === "loading" && members.length > 0;

    return (
        <AccessRow
            icon={<Users className="size-4" />}
            label={t("access.members.label")}
            description={members.length > 0 ? (
                <span className="inline-flex items-center gap-1.5">
                    {t("access.members.count", { count: members.length + invites.length, max: MAX_MEMBERS })}
                    {refreshing && <Loader2 className="size-3 animate-spin" aria-hidden="true" />}
                </span>
            ) : undefined}
        >
            {status === "error" ? (
                <div className="flex flex-col items-start gap-2">
                    <p className="text-xs text-destructive">{rt(loadError ?? "board.unknown")}</p>
                    <Button size="sm" variant="outline" className="h-8" onClick={onReload}>
                        {t("access.members.retry")}
                    </Button>
                </div>
            ) : loading ? (
                <p className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2 className="size-3.5 animate-spin" strokeWidth={1.5} />
                    {t("access.members.loading")}
                </p>
            ) : (
                <ul className="flex flex-col gap-2">
                    {members.map((member) => (
                        <MemberItem
                            key={member.userId}
                            member={member}
                            isSelf={member.userId === selfId}
                            canManage={canManage}
                            busy={pending !== null}
                            pending={pending === member.userId}
                            armed={armed === member.userId}
                            error={errors[member.userId]}
                            onRoleChange={(role) => onRoleChange(member, role)}
                            onRemove={() => onRemove(member)}
                        />
                    ))}
                    {invites.map((invite) => (
                        <InviteItem
                            key={invite.$id}
                            invite={invite}
                            busy={pending !== null}
                            pending={pending === invite.$id}
                            armed={armed === invite.$id}
                            error={errors[invite.$id]}
                            onRevoke={() => onRevoke(invite)}
                        />
                    ))}
                </ul>
            )}
        </AccessRow>
    );
}
