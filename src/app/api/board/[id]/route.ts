import { NextRequest, NextResponse } from "next/server";

import { boardErrorResponse } from "@/board/errors";
import { updateBoardSchema } from "@/board/board.schemas";
import { parseBoardId, requireBoardAccess, requireSessionUser } from "@/board/authorize.server";
import { deleteBoard, updateBoard } from "@/board/boards.server";
import { BoardSummary } from "@/board/types";

export async function PATCH(request: NextRequest, context: RouteContext<"/api/board/[id]">) {
    try {
        const boardId = parseBoardId((await context.params).id);
        const user = await requireSessionUser();

        const body = await request.json().catch(() => null);
        const parsed = updateBoardSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json({ error: "board.invalid" }, { status: 400 });
        }

        const changesDetails = parsed.data.title !== undefined || parsed.data.description !== undefined;

        await requireBoardAccess(boardId, user.$id, changesDetails ? "owner" : "editor");

        const board = await updateBoard(boardId, parsed.data);

        const patched: Omit<BoardSummary, "role" | "memberCount"> = {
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
        const boardId = parseBoardId((await context.params).id);
        const user = await requireSessionUser();

        await requireBoardAccess(boardId, user.$id, "owner");

        await deleteBoard(boardId);

        return new NextResponse(null, { status: 204 });

    } catch (error) {
        return boardErrorResponse(error);
    }
}