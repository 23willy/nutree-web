"use client";

import * as liveblocks from "./liveblocks/client";
import * as hocuspocus from "./hocuspocus/client";

import { importRecipe as importLiveblocks } from "./liveblocks/import";
import { importRecipe as importHocuspocus } from "./hocuspocus/import";

// the collaboration backend the browser talks to, picked at build time by NEXT_PUBLIC_COLLABORATION like collaboration.server.ts
const documentClient = process.env.NEXT_PUBLIC_COLLABORATION === "hocuspocus" ? hocuspocus : liveblocks;

export const { LiveBoard, useCollaborationExtension, useCollaborationReady, useSelfId, useOnlineUsers, useAccessChange, usePendingImport, useConnectionState } = documentClient;
export const importRecipe = process.env.NEXT_PUBLIC_COLLABORATION === "hocuspocus" ? importHocuspocus : importLiveblocks;
