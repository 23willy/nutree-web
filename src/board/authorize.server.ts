import {BoardRecord, BoardRole, ROLE_RANK} from "@/board/types";
import {getSessionUser, SessionUser} from "@/core/auth/session.server";
import {BoardError} from "@/board/errors";
import {getMembership} from "@/board/membership.server";
import {getBoard} from "@/board/boards.server";

export interface BoardAccess {
    board: BoardRecord;
    role: BoardRole;
}

export function hasRole(role: BoardRole, minRole: BoardRole): boolean {
    return ROLE_RANK[role] >= ROLE_RANK[minRole];
}

export async function requireSessionUser(): Promise<SessionUser> {
    const user = await getSessionUser();

    if (!user) {
        throw new BoardError(401, "auth.unknown");
    }

    return user;
}

// gate for access - returns 404 and not 403 to prevent scanning for board ids
export async function requireBoardAccess(boardId: string, userId: string, minRole: BoardRole): Promise<BoardAccess> {
    const membership = await getMembership(boardId, userId);

    if (!membership) {
        throw new BoardError(404, "board.notFound");
    }

    if (!hasRole(membership.role, minRole)) {
        throw new BoardError(403, "board.forbidden");
    }

    const board = await getBoard(boardId);

    return {
        board,
        role: membership.role
    };
}
