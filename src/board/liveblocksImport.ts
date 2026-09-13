import { createClient } from "@liveblocks/client";

import { buildRoomId } from "@/board/roomId";

import type { ParsedRecipe } from "@/core/recipes/types/recipeExport";


const client = createClient({
  authEndpoint: "/api/board/liveblocks-auth",
});

// enter the room to import recipeExport and leaves, inserted into the editor on the next load
export async function writePendingImport(boardId: string, recipe: ParsedRecipe): Promise<void> {
  const { room, leave } = client.enterRoom(buildRoomId(boardId), {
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