import {NextRequest, NextResponse} from "next/server";
import {createBoard, listBoardsForUser} from "@/board/boards.server";
import {requireSessionUser} from "@/board/authorize.server";
import {boardErrorResponse} from "@/board/errors";
import {createBoardSchema} from "@/board/board.schemas";
import {boardRateLimit} from "@/board/rateLimit.server";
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

        const limited = boardRateLimit(`board:create:${user.$id}`, CREATE_LIMIT, CREATE_WINDOW_MS);

        if (limited) {
            return limited;
        }

        const board = await createBoard(user.$id, parsed.data.title, parsed.data.description);

        const summary: BoardSummary = {
            id: board.$id,
            title: board.title,
            description: board.description,
            role: "owner",
            wordCount: board.wordCount,
            memberCount: 1,
            characterCount: board.characterCount,
            updatedAt: board.$updatedAt,
            ownerName: "",
        };

        return NextResponse.json(summary, { status: 201 });

    } catch (error) {
        return boardErrorResponse(error);
    }
}