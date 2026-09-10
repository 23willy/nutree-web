import {NextRequest, NextResponse} from "next/server";
import {createBoard, listBoardsForUser} from "@/board/boards.server";
import {requireSessionUser} from "@/board/authorize.server";
import {boardErrorResponse} from "@/board/errors";
import {createBoardSchema} from "@/board/board.schemas";
import {rateLimit} from "@/core/auth/utils/rateLimit";
import {BoardSummary} from "@/board/types";

const CREATE_LIMIT = 20;
const CREATE_WINDOW_MS = 60 * 60 * 1000;

export async function GET() {
    try {
        const user = await requireSessionUser();

        return NextResponse.json(await listBoardsForUser(user.$id));

    } catch (error) {
        return boardErrorResponse(error);
    }
}

export async function POST(request: NextRequest) {
    try {
        const user = await requireSessionUser();

        const body = await request.json().catch(() => null);
        const parsed = createBoardSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json({ error: "board.invalid" }, { status: 400 });
        }

        const limit = rateLimit(`board:create:${user.$id}`, CREATE_LIMIT, CREATE_WINDOW_MS);

        if (limit.limited) {
            return NextResponse.json(
                { error: "board.rateLimit" },
                {
                    status: 429,
                    headers: { "Retry-After": String(limit.retryAfterSeconds) }
                }
            );
        }

        const board = await createBoard(user.$id, parsed.data.title);

        const summary: BoardSummary = {
            id: board.$id,
            title: board.title,
            description: board.description,
            role: "owner",
            wordCount: board.wordCount,
            memberCount: 1,
            characterCount: board.characterCount,
            updatedAt: board.$updatedAt
        };

        return NextResponse.json(summary, { status: 201 });

    } catch (error) {
        return boardErrorResponse(error);
    }
}