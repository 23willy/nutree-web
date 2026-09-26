import {BoardRecord, BoardRole, MemberRecord, ROLE_RANK} from "@/board/types";
import { BoardError } from "@/board/errors";
import { getMembership } from "@/board/membership.server";
import { getBoard } from "@/board/boards.server";

import { getSessionUser, SessionUser } from "@/core/auth/session.server";
import { boardIdSchema } from "@/board/board.schemas";

export interface BoardAccess {
    board: BoardRecord;
    role: BoardRole;
}

export function parseId(id: string, notFoundKey = "board.notFound"): string {
    const parsed = boardIdSchema.safeParse(id);

    if (!parsed.success) {
        throw new BoardError(404, notFoundKey);
    }

    return parsed.data;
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

// membership gate - returns 404 and not 403 to prevent scanning for board ids
export async function requireBoardRole(boardId: string, userId: string, minRole: BoardRole): Promise<MemberRecord> {
    const membership = await getMembership(boardId, userId);

    if (!membership) {
        throw new BoardError(404, "board.notFound");
    }

    if (!hasRole(membership.role, minRole)) {
        throw new BoardError(403, "board.forbidden");
    }

    return membership;
}

// membership gate + board row
export async function requireBoardAccess(boardId: string, userId: string, minRole: BoardRole): Promise<BoardAccess> {
    const membership = await requireBoardRole(boardId, userId, minRole);

    return {
        board: await getBoard(boardId),
        role: membership.role
    }
}