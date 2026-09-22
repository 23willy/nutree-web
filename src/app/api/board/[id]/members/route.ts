import {NextRequest, NextResponse} from "next/server";
import {parseBoardId, requireBoardRole, requireSessionUser} from "@/board/authorize.server";
import {createServerUsers} from "@/core/auth/appwrite.server";
import {MAX_MEMBERS, MemberSummary} from "@/board/types";
import {addMember, listMembers, listMemberSummaries, removeMember} from "@/board/membership.server";
import {BoardError, boardErrorResponse} from "@/board/errors";
import {inviteSchema} from "@/board/board.schemas";
import {boardRateLimit} from "@/board/rateLimit.server";
import {Query} from "node-appwrite";
import {setRoomAccess} from "@/board/room.server";

const INVITE_LIMIT = 10;
const INVITE_WINDOW_MS = 60 * 60 * 1000;

const MEMBERS_LIMIT = 60;
const MEMBERS_WINDOW_MS = 60 * 1000;

export async function GET(_request: NextRequest, context: RouteContext<"/api/board/[id]/members">) {
    try {
        const boardId = parseBoardId((await context.params).id);
        const user = await requireSessionUser();

        await requireBoardRole(boardId, user.$id, "viewer");

        const limited = boardRateLimit(`board:members:${user.$id}:${boardId}`, MEMBERS_LIMIT, MEMBERS_WINDOW_MS);

        if (limited) {
            return limited;
        }

        return NextResponse.json(await listMemberSummaries(boardId));

    } catch (error) {
        return boardErrorResponse(error);
    }
}

export async function POST(request: NextRequest, context: RouteContext<"/api/board/[id]/members">) {
    try {
        const boardId = parseBoardId((await context.params).id);
        const user = await requireSessionUser();

        await requireBoardRole(boardId, user.$id, "owner");

        const body = await request.json().catch(() => null);
        const parsed = inviteSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json({ error: "board.invalid" }, { status: 400 });
        }

        const limited = boardRateLimit(`board:invite:${user.$id}`, INVITE_LIMIT, INVITE_WINDOW_MS);

        if (limited) {
            return limited;
        }

        const { users } = await createServerUsers().list({
            queries: [Query.equal("email", parsed.data.email), Query.limit(1)]
        });

        const invitee = users[0];

        if (!invitee) {
            throw new BoardError(404, "board.userNotFound");
        }

        if (invitee.$id === user.$id) {
            throw new BoardError(400, "board.selfInvite");
        }

        const members = await listMembers(boardId);

        if (members.length >= MAX_MEMBERS) {
            throw new BoardError(409, "board.memberLimit");
        }

        const member = await addMember(boardId, invitee.$id, parsed.data.role, user.$id);

        try {
            await setRoomAccess(boardId, invitee.$id, member.role);

        } catch (error) {
            console.error("[api/board/members] room access failed", error);
            await removeMember(boardId, invitee.$id).catch(() => undefined);
            throw new BoardError(502, "board.roomAccessFailed");
        }

        const summary: MemberSummary = {
            userId: member.userId,
            name: invitee.name,
            email: invitee.email,
            role: member.role
        };

        return NextResponse.json(summary, { status: 201 });

    } catch (error) {
        return boardErrorResponse(error);
    }
}
