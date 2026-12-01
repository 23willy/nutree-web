import { NextRequest, NextResponse } from "next/server";

import {BoardError, boardErrorResponse} from "@/features/board/utils/errors";
import { updateBoardSchema } from "@/features/board/board.schemas";
import {hasRole, parseId, requireBoardRole, requireSessionUser} from "@/features/board/server/authorize.server";
import { deleteBoard, updateBoard } from "@/features/board/server/boards.server";
import { BoardSummary } from "@/features/board/types";
import {boardRateLimit} from "@/features/board/server/boardRateLimit.server";

const DETAILS_LIMIT = 30;
const DETAILS_WINDOW_MS = 60 * 1000;

const STATS_LIMIT = 100;
const STATS_WINDOW_MS = 5 * 60 * 1000;

const DELETE_LIMIT = 20;
const DELETE_WINDOW_MS = 60 * 60 * 1000;

export async function PATCH(request: NextRequest, context: RouteContext<"/api/board/[id]">) {
    try {
        const boardId = parseId((await context.params).id);
        const user = await requireSessionUser();

        const membership = await requireBoardRole(boardId, user.$id, "editor");

        const body = await request.json().catch(() => null);
        const parsed = updateBoardSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json({ error: "board.invalid" }, { status: 400 });
        }

        const changesDetails = parsed.data.title !== undefined || parsed.data.description !== undefined;

        if (changesDetails && !hasRole(membership.role, "owner")) {
            throw new BoardError(403, "board.forbidden");
        }

        const limited = changesDetails
            ? boardRateLimit(`board:details:${user.$id}`, DETAILS_LIMIT, DETAILS_WINDOW_MS)
            : boardRateLimit(`board:stats:${user.$id}:${boardId}`, STATS_LIMIT, STATS_WINDOW_MS);

        if (limited) {
            return limited;
        }

        const board = await updateBoard(boardId, parsed.data);

        const patched: Omit<BoardSummary, "role" | "memberCount" | "ownerName"> = {
            id: board.$id,
            title: board.title,
            description: board.description,
            wordCount: board.wordCount,
            characterCount: board.characterCount,
            updatedAt: board.$updatedAt
        }

        return NextResponse.json(patched);

    } catch (error) {
        return boardErrorResponse(error);
    }
}

export async function DELETE(_request: NextRequest, context: RouteContext<"/api/board/[id]">) {
    try {
        const boardId = parseId((await context.params).id);
        const user = await requireSessionUser();

        await requireBoardRole(boardId, user.$id, "owner");

        const limited = boardRateLimit(`board:delete:${user.$id}`, DELETE_LIMIT, DELETE_WINDOW_MS);

        if (limited) {
            return limited;
        }

        await deleteBoard(boardId);

        return new NextResponse(null, { status: 204 });

    } catch (error) {
        return boardErrorResponse(error);
    }
}