"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";

import { useTranslation } from "@/core/settings/hooks/useTranslation";

import { useSelf, useErrorListener, useRoom } from "@liveblocks/react/suspense";

import { refreshBoards } from "@/board/hooks/useBoards";
import { fetchMembers } from "@/board/hooks/useMembers";
import { BoardRole } from "@/board/types";

import { toast } from "@/components/ui/sonner";

const NOT_ALLOWED = 4001;

type Props = { boardId: string, role: BoardRole };

export function BoardAccessGuard({ boardId, role }: Props) {
    const router = useRouter();
    const room = useRoom();
    const selfId = useSelf((me) => me.id);
    const hasLeft = useRef(false);

    const { t } = useTranslation("feedback");

    const leave = useCallback(() => {
        if (hasLeft.current) {
            return;
        }

        hasLeft.current = true;
        toast.error(t("board.accessRevoked"));

        void refreshBoards();
        router.replace("/boards");

    }, [router, t]);

    useErrorListener((error) => {
        if (error.context.type === "ROOM_CONNECTION_ERROR" && error.context.code === NOT_ALLOWED) {
            leave();
        }
    });

    // re-checks membership whenever the tab becomes visible
    useEffect(() => {
        async function recheck() {
            if (document.visibilityState !== "visible" || hasLeft.current) {
                return;
            }

            try {
                const members = await fetchMembers(boardId);
                const currentRole = members.find((member) => member.userId === selfId)?.role;

                if (!currentRole) {
                    leave();
                    return;
                }

                if (currentRole !== role) {
                    toast(t("board.roleChanged"));
                    router.refresh();
                    room.reconnect()
                }

            } catch (error) {
                if (error instanceof Error && (error.message === "board.notFound" || error.message === "board.forbidden")) {
                    leave();
                }
            }
        }

        document.addEventListener("visibilitychange", recheck);
        return () => document.removeEventListener("visibilitychange", recheck);
    }, [boardId, role, selfId, router, room, leave, t]);

    return null;
}