import { Liveblocks } from "@liveblocks/node";
import { serverEnv } from "@/core/auth/env.server";

export const liveblocks = new Liveblocks({ secret: serverEnv.LIVEBLOCKS_SECRET_KEY });