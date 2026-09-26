import {NextRequest, NextResponse} from "next/server";
import {parseId, requireBoardRole, requireSessionUser} from "@/board/authorize.server";
import {listMemberSummaries} from "@/board/membership.server";
import {boardErrorResponse} from "@/board/errors";
import {boardRateLimit} from "@/board/rateLimit.server";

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
