import { createClient } from "@liveblocks/client";

import { currentUserRoomId } from "@/board/roomId.client";

import type { ParsedRecipe } from "@/core/recipes/types/recipeExport";


const client = createClient({
  authEndpoint: "/api/board/liveblocks-auth",
});

export async function writePendingImport(boardId: string, recipe: ParsedRecipe): Promise<void> {
  const { room, leave } = client.enterRoom(currentUserRoomId(boardId), {
    initialPresence: { cursor: null },
    initialStorage: { pendingImport: null },
  });

  try {
    const { root } = await room.getStorage();
    root.set("pendingImport", JSON.stringify({ ...recipe, timestamp: Date.now() }));
    // Allow mutation to flush before disconnecting
    await new Promise<void>((resolve) => setTimeout(resolve, 1000));
  } finally {
    leave();
  }
}