import {NextRequest, NextResponse} from "next/server";
import {parseId, requireBoardRole, requireSessionUser} from "@/features/board/server/authorize.server";
import {listMemberSummaries} from "@/features/board/server/membership.server";
import {boardErrorResponse} from "@/features/board/utils/errors";
import {boardRateLimit} from "@/features/board/server/boardRateLimit.server";

const MEMBERS_LIMIT = 60;
const MEMBERS_WINDOW_MS = 60 * 1000;

export async function GET(_request: NextRequest, context: RouteContext<"/api/board/[id]/members">) {
    try {
        const boardId = parseId((await context.params).id);
        const user = await requireSessionUser();

        const membership = await requireBoardRole(boardId, user.$id, "viewer");

        const limited = boardRateLimit(`board:members:${user.$id}:${boardId}`, MEMBERS_LIMIT, MEMBERS_WINDOW_MS);

        if (limited) {
            return limited;
        }

        return NextResponse.json(await listMemberSummaries(boardId, membership.role === "owner"));

    } catch (error) {
        return boardErrorResponse(error);
    }
}
