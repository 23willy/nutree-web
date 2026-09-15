"use client";

import type { PropsWithChildren } from "react";
import { TextEditorProviders } from "@/board/components/TextEditorProviders";

export function Providers({ boardId, children }: PropsWithChildren<{ boardId: string }>) {

  return (
    <TextEditorProviders
      authEndpoint="/api/board/liveblocks-auth"
      resolveUsers={async ({ userIds }) => {
        const searchParams = new URLSearchParams([
            ["board", boardId],
            ...userIds.map((userId) => ["userIds", userId])
        ]);
        const response = await fetch(`/api/board/users?${searchParams}`);

        if (!response.ok) {
            throw new Error("Problem resolving users");
        }

        return response.json();
      }}
      resolveMentionSuggestions={async ({ text }) => {
          const searchParams = new URLSearchParams({ board: boardId, text})
          const response = await fetch(`/api/board/users/search?${ searchParams}`);

          if (!response.ok) {
              throw new Error("Problem resolving mention suggestions");
          }

          return response.json();
      }}
    >
      {children}
    </TextEditorProviders>
  );
}