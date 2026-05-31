import { Liveblocks } from "@liveblocks/node";
import { NextRequest } from "next/server";

const liveblocks = new Liveblocks({
  secret: process.env.LIVEBLOCKS_SECRET_KEY!,
});

function colorFromId(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
  return `hsl(${Math.abs(hash) % 360}, 70%, 60%)`;
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const userId: string = body.userId ?? `guest-${Math.random().toString(36).slice(2, 8)}`;
  const name: string = body.name ?? "Guest";

  const session = liveblocks.prepareSession(userId, {
    userInfo: {
      name,
      color: colorFromId(userId),
      avatar: body.avatar ?? "",
    },
  });

  session.allow(`liveblocks:examples:*`, session.FULL_ACCESS);
  session.allow(`nutree:board:*`, session.FULL_ACCESS);

  const { body: token, status } = await session.authorize();
  return new Response(token, { status });
}
