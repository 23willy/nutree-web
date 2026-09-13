import { buildRoomId } from "@/board/roomId";
import { liveblocks } from "@/board/liveblocks.server";
import { permissionsForRole } from "@/board/access";

import type { BoardRole } from "@/board/types";

import { LiveblocksError } from "@liveblocks/node";

export async function ensureRoom(boardId: string, ownerId: string): Promise<void> {
    await liveblocks.upsertRoom(buildRoomId(boardId), {
        update: {
            defaultAccesses: [],
            usersAccesses: {
                [ownerId]: permissionsForRole("owner")
            }
        }
    });
}

export async function setRoomAccess(boardId: string, userId: string, role: BoardRole | null): Promise<void> {
    await liveblocks.updateRoom(buildRoomId(boardId), {
        usersAccesses: {
            [userId]: role ? permissionsForRole(role): null
        }
    });
}

export async function deleteRoom(boardId: string): Promise<void> {
    try {
        await liveblocks.deleteRoom(buildRoomId(boardId));

    } catch (error) {
        if (error instanceof LiveblocksError && error.status=== 404) {
            return;
        }

        throw error;
    }
}