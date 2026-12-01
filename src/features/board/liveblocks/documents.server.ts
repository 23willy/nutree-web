import { buildDocumentId } from "@/features/board/utils/documentId";
import { getLiveblocks } from "@/features/board/liveblocks/liveblocks.server";
import { permissionsForRole } from "@/features/board/liveblocks/access";

import type { BoardRole } from "@/features/board/types";

import { LiveblocksError } from "@liveblocks/node";

export async function createDocument(boardId: string, ownerId: string): Promise<void> {
    await getLiveblocks().upsertRoom(buildDocumentId(boardId), {
        update: {
            defaultAccesses: [],
            usersAccesses: {
                [ownerId]: permissionsForRole("owner")
            }
        }
    });
}

export async function setAccess(boardId: string, userId: string, role: BoardRole | null): Promise<void> {
    await getLiveblocks().updateRoom(buildDocumentId(boardId), {
        usersAccesses: {
            [userId]: role ? permissionsForRole(role): null
        }
    });
}

export async function deleteDocument(boardId: string): Promise<void> {
    try {
        await getLiveblocks().deleteRoom(buildDocumentId(boardId));

    } catch (error) {
        if (error instanceof LiveblocksError && error.status=== 404) {
            return;
        }

        throw error;
    }
}

// broadcasts accessChanged to everyone on the board so the affected user's guard rechecks the role
export async function notifyAccessChanged(boardId: string, userId: string): Promise<void> {
    await getLiveblocks().broadcastEvent(buildDocumentId(boardId), { type: "accessChanged", userId })
        .catch((error) => console.error("[liveblocks] failed to broadcast accessChanged:", error))
}