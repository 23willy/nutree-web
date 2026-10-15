"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";

import { useTranslation } from "@/core/settings/hooks/useTranslation";

import {useSelf, useErrorListener, useEventListener} from "@liveblocks/react/suspense";

import { refreshBoards } from "@/board/hooks/useBoards";
import { fetchOwnRole } from "@/board/hooks/useMembers";
import { BoardRole } from "@/board/types";
import { isIntentionalExit, resetIntentionalExit } from "@/board/intentionalExit";

import { toast } from "@/components/ui/sonner";
import { STORAGE_KEYS } from "@/lib/storageKeys";

const NOT_ALLOWED = 4001;

type Props = { boardId: string, role: BoardRole };

export function BoardAccessGuard({ boardId, role }: Props) {
    const router = useRouter();
    const selfId = useSelf((me) => me.id);
    const hasLeft = useRef(false);

    const { t } = useTranslation("feedback");

    const leave = useCallback(() => {
        if (hasLeft.current || isIntentionalExit()) {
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

    useEffect(() => {
        resetIntentionalExit();
    }, []);

    // recheck the own role has changed
    const recheck = useCallback(async () => {
        if (hasLeft.current) {
            return;
        }

        try {
            const currentRole = await fetchOwnRole(boardId);

            if (currentRole !== role) {
                sessionStorage.setItem(STORAGE_KEYS.boardRoleChanged, "1");
                window.location.reload();
            }

        } catch (error) {
            if (error instanceof Error && (error.message === "board.notFound" || error.message === "board.forbidden")) {
                leave();
            }
        }
    }, [boardId, role, leave]);

    // recheck when accessChanged is broadcasted
    useEventListener(({ event, connectionId }) => {
        if (connectionId === -1 && event.type === "accessChanged" && event.userId === selfId ) {
            void recheck();
        }
    });

    // recheck when the tab becomes visible
    useEffect(() => {
        if (sessionStorage.getItem(STORAGE_KEYS.boardRoleChanged)) {
            sessionStorage.removeItem(STORAGE_KEYS.boardRoleChanged);
            toast(t("board.roleChanged"));
        }

    }, [t]);

    useEffect(() => {
        function onVisible() {
            if (document.visibilityState === "visible") {
                void recheck();
            }
        }

        document.addEventListener("visibilitychange", onVisible);
        return () => document.removeEventListener("visibilitychange", onVisible);
    }, [recheck]);

    return null;

}
