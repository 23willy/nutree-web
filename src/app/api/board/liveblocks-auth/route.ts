import { requireSessionUser } from "@/board/authorize.server";
import { liveblocks } from "@/board/liveblocks.server";
import { userColorFromId } from "@/board/userColor";
import { boardErrorResponse } from "@/board/errors";

export async function POST() {
  try {
    const user = await requireSessionUser();

    const { body, status } = await liveblocks.identifyUser(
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