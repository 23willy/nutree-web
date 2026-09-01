import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/core/auth/session.server";
import { boardAccess } from "@/board/access";
import { liveblocks } from "@/board/liveblocks.server";
import { userColorFromId } from "@/board/userColor";

export async function POST(request: NextRequest) {
  const user = await getSessionUser();

  if (!user) {
    return NextResponse.json({ error: "auth.unknown" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const room: unknown = body?.room;

  if (typeof room === "string" && (await boardAccess.accessFor(user.$id, room)) === "none") {
    return NextResponse.json({ error: "board.forbidden"}, { status: 403 });
  }

  const session = liveblocks.prepareSession(user.$id, {
    userInfo: {
      name: user.name,
      color: userColorFromId(user.$id)
    }
  });

  for (const grant of await boardAccess.grantsFor(user.$id)) {
    session.allow(
        grant.pattern,
        grant.access === "write" ? session.FULL_ACCESS : session.READ_ACCESS
    )
  }

  const { body: token, status } = await session.authorize();

  return new Response(token, { status });

}