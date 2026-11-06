import * as liveblocks from "./liveblocks/documents.server";
import * as hocuspocus from "./hocuspocus/documents.server";

const documentHost: typeof liveblocks = process.env.NEXT_PUBLIC_COLLABORATION === "hocuspocus" ? hocuspocus : liveblocks;

export const { createDocument, deleteDocument, setAccess, notifyAccessChanged } = documentHost;