import { Liveblocks } from "@liveblocks/node";
import { serverEnv } from "@/features/auth/env.server";

let client: Liveblocks | undefined;

export function getLiveblocks(): Liveblocks {
    if (!client) {
        client = new Liveblocks({ secret: serverEnv.LIVEBLOCKS_SECRET_KEY! });
    }

    return client;
}