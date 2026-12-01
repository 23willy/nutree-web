import { NextRequest, NextResponse } from "next/server";

import { parseId, requireBoardRole, requireSessionUser } from "@/features/board/server/authorize.server";
import { boardRateLimit } from "@/features/board/server/boardRateLimit.server";
import { boardErrorResponse } from "@/features/board/utils/errors";

const ROLE_LIMIT = 60;
const ROLE_WINDOW_MS = 60 * 1000;

export async function GET(_request: NextRequest, context: RouteContext<"/api/board/[id]/role">) {
    try {
        const boardId = parseId((await context.params).id);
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
