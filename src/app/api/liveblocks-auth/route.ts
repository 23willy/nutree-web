import { Liveblocks } from "@liveblocks/node";
import { NextRequest } from "next/server";

const liveblocks = new Liveblocks({
  secret: process.env.LIVEBLOCKS_SECRET_KEY!,
});

export async function POST(req: NextRequest) {
  // Get the current user from your auth system (Appwrite)
  // For now we pass a guest identity — replace with real user data
  const { userId, userInfo } = await getUserFromRequest(req);

  const session = liveblocks.prepareSession(userId, {
    userInfo,
  });

  // Allow access to any room — restrict as needed
  session.allow("*", session.FULL_ACCESS);

  const { status, body } = await session.authorize();
  return new Response(body, { status });
}

function colorFromId(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = id.charCodeAt(i) + ((hash << 5) - hash);
  return `hsl(${Math.abs(hash) % 360}, 70%, 60%)`;
}

async function getUserFromRequest(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const userId: string = body.userId ?? `guest-${Math.random().toString(36).slice(2, 8)}`;
  return {
    userId,
    userInfo: {
      name: body.name ?? "Guest",
      color: colorFromId(userId),
      avatar: body.avatar ?? "",
    },
  };
}