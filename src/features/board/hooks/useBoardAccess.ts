"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import { useRouter } from "next/navigation";

import { toast } from "@/components/ui/sonner";
import { useTranslation } from "@/features/settings/hooks/useTranslation";

import { inviteSchema } from "@/features/board/board.schemas";
import { withIntentionalExit } from "@/features/board/utils/intentionalExit";
import { memberName } from "@/features/board/utils/memberName";
import { BoardDetails, deleteBoard, refreshBoards, updateBoardDetails } from "@/features/board/hooks/useBoards";
import { changeMemberRole, inviteMember, removeBoardMember, revokeInvite, useMembers } from "@/features/board/hooks/useMembers";
import { AssignableRole, InviteRecord, MemberSummary } from "@/features/board/types";

type Outcome = "reload" | "stay" | "exit";

function withoutKey(errors: Record<string, string>, key: string): Record<string, string> {
    const next = { ...errors };
    delete next[key];
    return next;
}

// members, details and every mutation of the board settings dialog, one mutation at a time with errors per action key
export function useBoardAccess(boardId: string, selfId: string, initialDetails: BoardDetails, isOwner: boolean) {
    const router = useRouter();
    const { t } = useTranslation("boards");
    const { members, invites, status, error: loadError, refresh } = useMembers(boardId, isOwner);

    const [details, setDetails] = useState(initialDetails);
    const [pending, setPending] = useState<string | null>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});

    const busy = useRef(false);
    const changed = useRef(false);

    const sortedMembers = useMemo(() => {
        const rank = (member: MemberSummary) => member.role === "owner" ? 0 : member.userId === selfId ? 1 : 2;

        return [...members].sort((a, b) => rank(a) - rank(b) || memberName(a).localeCompare(memberName(b)));
    }, [members, selfId]);

    const displayName = useCallback((member: MemberSummary) => memberName(member) || t("access.members.unknown"), [t]);

    const run = useCallback(async (key: string, action: () => Promise<void>, outcome: Outcome = "reload"): Promise<boolean> => {
        if (busy.current) {
            return false;
        }

        busy.current = true;
        setPending(key);
        setErrors((prev) => withoutKey(prev, key));

        try {
            await action();
        } catch (error) {
            setErrors((prev) => ({ ...prev, [key]: error instanceof Error ? error.message : "board.unknown" }));
            busy.current = false;
            setPending(null);
            return false;
        }

        changed.current = true;

        if (outcome === "exit") {
            return true;
        }

        if (outcome === "reload") {
            await refresh();
        }

        busy.current = false;
        setPending(null);
        return true;
    }, [refresh]);

    const invite = useCallback(async (email: string, role: AssignableRole): Promise<boolean> => {
        const parsed = inviteSchema.safeParse({ email, role });

        if (!parsed.success) {
            setErrors((prev) => ({ ...prev, invite: "board.invalid" }));
            return false;
        }

        return run("invite", async () => {
            const { invite, mailSent } = await inviteMember(boardId, parsed.data.email, parsed.data.role);

            if (mailSent) {
                toast.success(t("access.invite.success", { email: invite.email }));
            } else {
                toast.warning(t("access.invite.mailFailed", { email: invite.email }));
            }
        });
    }, [boardId, run, t]);

    const revoke = useCallback((invite: InviteRecord) => run(invite.$id, async () => {
        await revokeInvite(boardId, invite.$id);
        toast.success(t("access.members.revoked", { email: invite.email }));
    }), [boardId, run, t]);

    const changeRole = useCallback((member: MemberSummary, role: AssignableRole) => run(member.userId, async () => {
        await changeMemberRole(boardId, member.userId, role);
        toast.success(t("access.members.roleUpdated", { name: displayName(member), role: t(`access.roles.${role}`) }));
    }), [boardId, displayName, run, t]);

    const remove = useCallback((member: MemberSummary) => run(member.userId, async () => {
        await removeBoardMember(boardId, member.userId);
        toast.success(t("access.members.removed", { name: displayName(member) }));
    }), [boardId, displayName, run, t]);

    const leave = useCallback(() => run("leave", async () => {
        await withIntentionalExit(() => removeBoardMember(boardId, selfId));
        await refreshBoards();
        toast.success(t("access.self.left"));
        router.replace("/boards");
    }, "exit"), [boardId, selfId, router, run, t]);

    const saveDetails = useCallback((next: BoardDetails) => run("details", async () => {
        setDetails(await updateBoardDetails(boardId, next));
        toast.success(t("access.details.saved"));
    }, "stay"), [boardId, run, t]);

    const removeBoard = useCallback(() => run("delete", async () => {
        await withIntentionalExit(() => deleteBoard(boardId));
        toast.success(t("access.delete.deleted"));
        router.replace("/boards");
    }, "exit"), [boardId, router, run, t]);

    // clears stale errors and loads the latest members
    const open = useCallback(() => {
        setErrors({});
        void refresh();
    }, [refresh]);

    // the boards list only needs a refetch when something changed
    const close = useCallback(() => {
        if (changed.current) {
            changed.current = false;
            void refreshBoards();
        }
    }, []);

    return {
        members: sortedMembers,
        invites,
        status,
        loadError,
        reload: refresh,
        details,
        pending,
        errors,
        invite,
        changeRole,
        remove,
        revoke,
        leave,
        saveDetails,
        removeBoard,
        open,
        close
    };
}
