import { requireSessionUser } from "@/features/board/server/authorize.server";
import { getLiveblocks } from "@/features/board/liveblocks/liveblocks.server";
import { userColorFromId } from "@/features/board/utils/userColor";
import { boardErrorResponse } from "@/features/board/utils/errors";
import { boardRateLimit } from "@/features/board/server/boardRateLimit.server";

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