import {NextResponse} from "next/server";
import {requireSessionUser} from "@/features/board/server/authorize.server";
import {listInvitesForEmail, toReceivedInvites} from "@/features/board/server/invites.server";
import {boardErrorResponse} from "@/features/board/utils/errors";
import {boardRateLimit} from "@/features/board/server/boardRateLimit.server";

const LIST_LIMIT = 60;
const LIST_WINDOW_MS = 60 * 1000;

// own pending invites
export async function GET() {
    try {
        const user = await requireSessionUser();

        const limited = boardRateLimit(`board:received:${user.$id}`, LIST_LIMIT, LIST_WINDOW_MS);

        if (limited) {
            return limited;
        }

        return NextResponse.json(await toReceivedInvites(await listInvitesForEmail(user.email.toLowerCase())));

    } catch (error) {
        return boardErrorResponse(error);
    }
}
