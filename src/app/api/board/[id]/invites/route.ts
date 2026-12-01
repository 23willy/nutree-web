import {NextRequest, NextResponse} from "next/server";
import {Query} from "node-appwrite";
import {createServerUsers} from "@/features/auth/appwrite.server";
import {parseId, requireBoardAccess, requireBoardRole, requireSessionUser} from "@/features/board/server/authorize.server";
import {MAX_MEMBERS} from "@/features/board/types";
import {accountName, getMembership, listMembers} from "@/features/board/server/membership.server";
import {createInvite, deleteExpiredInvites, inviteMail, listBoardInvites} from "@/features/board/server/invites.server";
import {BoardError, boardErrorResponse} from "@/features/board/utils/errors";
import {inviteSchema} from "@/features/board/board.schemas";
import {boardRateLimit} from "@/features/board/server/boardRateLimit.server";
import {sendMail} from "@/features/mail/mail.server";
import {preferredLanguage} from "@/locales/registry";
import {serverEnv} from "@/features/auth/env.server";

const INVITE_LIMIT = 10;
const INVITE_WINDOW_MS = 60 * 60 * 1000;

const LIST_LIMIT = 60;
const LIST_WINDOW_MS = 60 * 1000;

// owner only
export async function GET(_request: NextRequest, context: RouteContext<"/api/board/[id]/invites">) {
    try {
        const boardId = parseId((await context.params).id);
        const user = await requireSessionUser();

        await requireBoardRole(boardId, user.$id, "owner");

        const limited = boardRateLimit(`board:invites:${user.$id}:${boardId}`, LIST_LIMIT, LIST_WINDOW_MS);

        if (limited) {
            return limited;
        }

        return NextResponse.json(await listBoardInvites(boardId));

    } catch (error) {
        return boardErrorResponse(error);
    }
}

// owner only, same response for any email
export async function POST(request: NextRequest, context: RouteContext<"/api/board/[id]/invites">) {
    try {
        const boardId = parseId((await context.params).id);
        const user = await requireSessionUser();

        const { board } = await requireBoardAccess(boardId, user.$id, "owner");

        const body = await request.json().catch(() => null);
        const parsed = inviteSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json({ error: "board.invalid" }, { status: 400 });
        }

        const limited = boardRateLimit(`board:invite:${user.$id}`, INVITE_LIMIT, INVITE_WINDOW_MS);

        if (limited) {
            return limited;
        }

        const { email, role } = parsed.data;

        if (email === user.email.toLowerCase()) {
            throw new BoardError(400, "board.selfInvite");
        }

        const { users } = await createServerUsers().list({ queries: [Query.equal("email", email), Query.limit(1)] });

        if (users[0] && await getMembership(boardId, users[0].$id)) {
            throw new BoardError(409, "board.memberAlreadyExists");
        }

        await deleteExpiredInvites(boardId);

        const [members, invites] = await Promise.all([listMembers(boardId), listBoardInvites(boardId)]);

        if (members.length + invites.length >= MAX_MEMBERS) {
            throw new BoardError(409, "board.memberLimit");
        }

        const { invite, token } = await createInvite(boardId, email, role, user.$id);

        const link = new URL("/invite/" + invite.$id, serverEnv.APP_URL);
        link.searchParams.set("token", token);

        const mailSent = await sendMail(await inviteMail({
            to: email,
            link: link.toString(),
            inviter: accountName(user),
            role,
            boardTitle: board.title,
            locale: preferredLanguage(request)
        }));

        return NextResponse.json({ invite, mailSent }, { status: 201 });

    } catch (error) {
        return boardErrorResponse(error);
    }
}
