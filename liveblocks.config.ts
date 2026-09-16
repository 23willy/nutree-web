// Liveblocks v3 type augmentation
// https://liveblocks.io/docs/api-reference/liveblocks-react#TypeScript

declare global {
  interface Liveblocks {
    Presence: {
      cursor: { x: number; y: number } | null;
    };
    UserMeta: {
      id: string;
      info: {
        name: string;
        color: string;
        avatar?: string;
      };
    };
    Storage: {
      // JSON-encoded { recipeTitle, ingredients, timestamp } — string avoids LiveObject nesting
      pendingImport: string | null;
    };
    RoomEvent: {
      type: "accessChanged"; userId: string
    }
  }
}

export {};