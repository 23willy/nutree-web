"use client";

import * as liveblocks from "./liveblocks/client";
import * as hocuspocus from "./hocuspocus/client";

// the collaboration backend the browser talks to, picked at build time by NEXT_PUBLIC_COLLABORATION like collaboration.server.ts
const documentClient = process.env.NEXT_PUBLIC_COLLABORATION === "hocuspocus" ? hocuspocus : liveblocks;

export const { LiveBoard, useCollaborationExtension, useCollaborationReady, useSelfId, useOnlineUsers, useAccessChange, usePendingImport } = documentClient;
export { importRecipe } from "./liveblocks/import";
