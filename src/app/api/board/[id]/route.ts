import {BoardError, boardErrorResponse} from "@/board/errors";
import {boardIdSchema, updateBoardSchema} from "@/board/board.schemas";
import {NextRequest, NextResponse} from "next/server";
import {requireBoardAccess, requireSessionUser} from "@/board/authorize.server";
import {deleteBoard, updateBoard} from "@/board/boards.server";
import {BoardSummary} from "@/board/types";

function parseBoardId(id: string): string {
    const parsed = boardIdSchema.safeParse(id);

    if (!parsed.success) {
        throw new BoardError(404, "board.notFound");
    }

    return parsed.data;
}

export async function PATCH(request: NextRequest, context: RouteContext<"/api/board/[id]">) {
    try {
        const boardId = parseBoardId((await context.params).id);
        const user = await requireSessionUser();

        await requireBoardAccess(boardId, user.$id, "editor");

        const body = await request.json().catch(() => null);
        const parsed = updateBoardSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json({ error: "board.invalid" }, { status: 400 });
        }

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