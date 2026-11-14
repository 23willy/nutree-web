import { requireSessionUser } from "@/board/authorize.server";
import { getLiveblocks } from "@/board/liveblocks/liveblocks.server";
import { userColorFromId } from "@/board/userColor";
import { boardErrorResponse } from "@/board/errors";
import { boardRateLimit } from "@/board/rateLimit.server";

const AUTH_LIMIT = 30;
const AUTH_WINDOW_MS = 60 * 1000;

export async function POST() {
  try {
    const user = await requireSessionUser();

    const limited = boardRateLimit(`board:liveblocks:auth:${user.$id}`, AUTH_LIMIT, AUTH_WINDOW_MS);

    if (limited) {
        return limited;
    }

    const { body, status } = await getLiveblocks().identifyUser(
        {
          userId: user.$id,
          groupIds: []
        },
        {
          userInfo: {
            name: user.name,
            color: userColorFromId(user.$id)
          }
        }
    )
    return new Response(body, { status });

  } catch (error) {
    return boardErrorResponse(error);
  }
}