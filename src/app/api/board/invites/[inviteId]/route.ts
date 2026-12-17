import {NextRequest, NextResponse} from "next/server";
import {parseId, requireSessionUser} from "@/features/board/server/authorize.server";
import {SessionUser} from "@/features/auth/session.server";
import {InviteRecord, MAX_MEMBERS} from "@/features/board/types";
import {deleteInvite, findOwnInvite} from "@/features/board/server/invites.server";
import {addMember, getMembership, listMembers, removeMember} from "@/features/board/server/membership.server";
import { setAccess } from "@/features/board/collaboration.server";
import {BoardError, boardErrorResponse} from "@/features/board/utils/errors";
import {boardRateLimit} from "@/features/board/server/boardRateLimit.server";

const RESPOND_LIMIT = 30;
const RESPOND_WINDOW_MS = 60 * 60 * 1000;

// invite matching the token, or this user's verified email without one
async function requireOwnInvite(inviteId: string, token: string | undefined, user: SessionUser): Promise<InviteRecord> {
    const invite = await findOwnInvite(parseId(inviteId, "board.inviteNotFound"), token, user.email);

    if (!invite) {
        throw new BoardError(404, "board.inviteNotFound");
    }

    if (!token && !user.emailVerification) {
        throw new BoardError(403, "board.emailUnverified");
    }

    return invite;
}

async function tokenFrom(request: NextRequest): Promise<string | undefined> {
    const body = await request.json().catch(() => null);
    return typeof body?.token === "string" ? body.token : undefined;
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
export async function POST(request: NextRequest, context: RouteContext<"/api/board/invites/[inviteId]">) {
    try {
        const user = await requireSessionUser();

        const limited = boardRateLimit(`board:respond:${user.$id}`, RESPOND_LIMIT, RESPOND_WINDOW_MS);

        if (limited) {
            return limited;
        }

        const invite = await requireOwnInvite((await context.params).inviteId, await tokenFrom(request), user);

        if (!await getMembership(invite.boardId, user.$id)) {
            await joinBoard(invite, user.$id);
        }

        await deleteInvite(invite.$id);

        return NextResponse.json({ boardId: invite.boardId });

    } catch (error) {
        return boardErrorResponse(error);
    }
}

// decline
export async function DELETE(request: NextRequest, context: RouteContext<"/api/board/invites/[inviteId]">) {
    try {
        const user = await requireSessionUser();

        const limited = boardRateLimit(`board:respond:${user.$id}`, RESPOND_LIMIT, RESPOND_WINDOW_MS);

        if (limited) {
            return limited;
        }

        const invite = await requireOwnInvite((await context.params).inviteId, await tokenFrom(request), user);

        await deleteInvite(invite.$id);

        return new NextResponse(null, { status: 204 });

    } catch (error) {
        return boardErrorResponse(error);
    }
}
