import { createClient } from "@liveblocks/client";

import { buildDocumentId } from "@/features/board/utils/documentId";

import type { ParsedRecipe } from "@/features/recipe/types/recipeExport";


const client = createClient({
  authEndpoint: "/api/board/liveblocks-auth",
});

// joins the board's room just long enough to leave the recipe in storage, the next opened editor appends it
export async function importRecipe(boardId: string, recipe: ParsedRecipe): Promise<void> {
  const { room, leave } = client.enterRoom(buildDocumentId(boardId), {
    initialPresence: { cursor: null },
    initialStorage: { pendingImport: null },
  });

  try {
    const { root } = await room.getStorage();
    root.set("pendingImport", JSON.stringify(recipe));
    // Allow mutation to flush before disconnecting
    await new Promise<void>((resolve) => setTimeout(resolve, 1000));

  } finally {
    leave();

  }
}