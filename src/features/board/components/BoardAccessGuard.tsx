"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";

import { useTranslation } from "@/features/settings/hooks/useTranslation";

import { useAccessChange } from "@/features/board/collaboration.client";

import { refreshBoards } from "@/features/board/hooks/useBoards";
import { fetchOwnRole } from "@/features/board/hooks/useMembers";
import { BoardRole } from "@/features/board/types";
import { isIntentionalExit, resetIntentionalExit } from "@/features/board/utils/intentionalExit";

import { toast } from "@/components/ui/sonner";
import { STORAGE_KEYS } from "@/lib/storageKeys";

type Props = { boardId: string, role: BoardRole };

export function BoardAccessGuard({ boardId, role }: Props) {
    const router = useRouter();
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
            if (error instanceof Error && (error.message === "board.notFound" || error.message === "board.forbidden" || error.message === "auth.unknown")) {
                leave();
            }
        }
    }, [boardId, role, leave]);

    // recheck the own role when access was removed or changed
    useAccessChange(() => void recheck());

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
