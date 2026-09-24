import { NextRequest, NextResponse } from "next/server";

import { parseBoardId, requireBoardRole, requireSessionUser } from "@/board/authorize.server";
import { boardRateLimit } from "@/board/rateLimit.server";
import { boardErrorResponse } from "@/board/errors";

const ROLE_LIMIT = 60;
const ROLE_WINDOW_MS = 60 * 1000;

export async function GET(_request: NextRequest, context: RouteContext<"/api/board/[id]/role">) {
    try {
        const boardId = parseBoardId((await context.params).id);
        const user = await requireSessionUser();

        const membership = await requireBoardRole(boardId, user.$id, "viewer");

        const limited = boardRateLimit(`board:role:${user.$id}:${boardId}`, ROLE_LIMIT, ROLE_WINDOW_MS);

        if (limited) {
            return limited;
        }

        return NextResponse.json({ role: membership.role });

    } catch (error) {
        return boardErrorResponse(error);
    }
}
