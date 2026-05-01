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

async function getUserFromRequest(_req: NextRequest) {
  // TODO: pull real identity from Appwrite session cookie
  return {
    userId: `guest-${Math.random().toString(36).slice(2, 8)}`,
    userInfo: {
      name: "Guest",
      color: "#" + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, "0"),
      avatar: "",
    },
  };
}