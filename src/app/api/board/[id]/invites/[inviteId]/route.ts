import {NextRequest, NextResponse} from "next/server";
import {parseId, requireBoardRole, requireSessionUser} from "@/features/board/server/authorize.server";
import {deleteInvite, getInvite} from "@/features/board/server/invites.server";
import {BoardError, boardErrorResponse} from "@/features/board/utils/errors";
import {boardRateLimit} from "@/features/board/server/boardRateLimit.server";

const REVOKE_LIMIT = 60;
const REVOKE_WINDOW_MS = 60 * 60 * 1000;

// owner only
export async function DELETE(_request: NextRequest, context: RouteContext<"/api/board/[id]/invites/[inviteId]">) {
    try {
        const params = await context.params;
        const boardId = parseId(params.id);
        const user = await requireSessionUser();

        await requireBoardRole(boardId, user.$id, "owner");

        const limited = boardRateLimit(`board:membership:${user.$id}`, REVOKE_LIMIT, REVOKE_WINDOW_MS);

        if (limited) {
            return limited;
        }

        const invite = await getInvite(parseId(params.inviteId, "board.inviteNotFound"));

        if (!invite || invite.boardId !== boardId) {
            throw new BoardError(404, "board.inviteNotFound");
        }

        await deleteInvite(invite.$id);

        return new NextResponse(null, { status: 204 });

    } catch (error) {
        return boardErrorResponse(error);
    }
}
