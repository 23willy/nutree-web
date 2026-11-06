import {NextRequest, NextResponse} from "next/server";
import {parseId, requireSessionUser} from "@/board/authorize.server";
import {SessionUser} from "@/core/auth/session.server";
import {InviteRecord, MAX_MEMBERS} from "@/board/types";
import {deleteInvite, getInvite} from "@/board/invites.server";
import {addMember, getMembership, listMembers, removeMember} from "@/board/membership.server";
import { setAccess } from "@/board/collaboration.server";
import {BoardError, boardErrorResponse} from "@/board/errors";
import {boardRateLimit} from "@/board/rateLimit.server";

const RESPOND_LIMIT = 30;
const RESPOND_WINDOW_MS = 60 * 60 * 1000;

// invite sent to this user's email, 404 otherwise
async function requireOwnInvite(inviteId: string, user: SessionUser): Promise<InviteRecord> {
    const invite = await getInvite(parseId(inviteId, "board.inviteNotFound"));

    if (!invite || invite.email !== user.email.toLowerCase()) {
        throw new BoardError(404, "board.inviteNotFound");
    }

    return invite;
}

// member row + document access, rolled back on failure
async function joinBoard(invite: InviteRecord, userId: string): Promise<void> {
    if ((await listMembers(invite.boardId)).length >= MAX_MEMBERS) {
        throw new BoardError(409, "board.memberLimit");
    }

    await addMember(invite.boardId, userId, invite.role, invite.invitedBy);

    try {
        await setAccess(invite.boardId, userId, invite.role);

    } catch (error) {
        console.error("[api/board/invites] access update failed", error);
        await removeMember(invite.boardId, userId).catch(() => undefined);
        throw new BoardError(502, "board.accessUpdateFailed");
    }
}

// accept
export async function POST(_request: NextRequest, context: RouteContext<"/api/board/invites/[inviteId]">) {
    try {
        const user = await requireSessionUser();

        const limited = boardRateLimit(`board:respond:${user.$id}`, RESPOND_LIMIT, RESPOND_WINDOW_MS);

        if (limited) {
            return limited;
        }

        const invite = await requireOwnInvite((await context.params).inviteId, user);

        if (!await getMembership(invite.boardId, user.$id)) {
            await joinBoard(invite, user.$id);
        }

        await deleteInvite(invite.$id);

        return new NextResponse(null, { status: 204 });

    } catch (error) {
        return boardErrorResponse(error);
    }
}

// decline
export async function DELETE(_request: NextRequest, context: RouteContext<"/api/board/invites/[inviteId]">) {
    try {
        const user = await requireSessionUser();

        const limited = boardRateLimit(`board:respond:${user.$id}`, RESPOND_LIMIT, RESPOND_WINDOW_MS);

        if (limited) {
            return limited;
        }

        const invite = await requireOwnInvite((await context.params).inviteId, user);

        await deleteInvite(invite.$id);

        return new NextResponse(null, { status: 204 });

    } catch (error) {
        return boardErrorResponse(error);
    }
}
