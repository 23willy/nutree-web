import {NextRequest, NextResponse} from "next/server";
import {parseBoardId, requireBoardAccess, requireSessionUser} from "@/board/authorize.server";
import {createServerUsers} from "@/core/auth/appwrite.server";
import {MAX_MEMBERS, MemberSummary} from "@/board/types";
import {addMember, listMembers, removeMember} from "@/board/membership.server";
import {BoardError, boardErrorResponse} from "@/board/errors";
import {inviteSchema} from "@/board/board.schemas";
import {rateLimit} from "@/core/auth/utils/rateLimit";
import {Query} from "node-appwrite";
import {setRoomAccess} from "@/board/room.server";

const INVITE_LIMIT = 10;
const INVITE_WINDOW_MS = 60 * 60 * 1000;

export async function GET(_request: NextRequest, context: RouteContext<"/api/board/[id]/members">) {
    try {
        const boardId = parseBoardId((await context.params).id);
        const user = await requireSessionUser();

        await requireBoardAccess(boardId, user.$id, "viewer");

        const members = await listMembers(boardId);
        const users = createServerUsers();

        const summaries: MemberSummary[] = await Promise.all(members.map(async (member) => {
            const account = await users.get({ userId: member.userId }).catch(() => null);

            return {
                userId: member.userId,
                name: account?.name ?? "",
                email: account?.email ?? "",
                role: member.role
            }
        }));

        return NextResponse.json(summaries);

    } catch (error) {
        return boardErrorResponse(error);
    }
}

export async function POST(request: NextRequest, context: RouteContext<"/api/board/[id]/members">) {
    try {
        const boardId = parseBoardId((await context.params).id);
        const user = await requireSessionUser();

        await requireBoardAccess(boardId, user.$id, "owner");

        const body = await request.json().catch(() => null);
        const parsed = inviteSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json({ error: "board.invalid" }, { status: 400 });
        }

        const limit = rateLimit(`board:invite:${user.$id}`, INVITE_LIMIT, INVITE_WINDOW_MS);

        if (limit.limited) {
            return NextResponse.json(
                { error: "board.rateLimit"},
                {
                    status: 429,
                    headers: { "Retry-After": String(limit.retryAfterSeconds) }
                }
            );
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
