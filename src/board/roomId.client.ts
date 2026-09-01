"use client";

import { useAuthStore } from "@/core/auth/stores/AuthStore";
import { buildRoomId } from "@/board/roomId";

export function currentUserRoomId(boardId: string): string {
    const user = useAuthStore.getState().current;

    if (!user) {
        throw new Error("[!] currentUserRoomId called without a signed-in user");
    }

    return buildRoomId({ ownerId: user.$id, boardId  });
}