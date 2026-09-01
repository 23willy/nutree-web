"use client";

import type { PropsWithChildren } from "react";
import { TextEditorProviders } from "@/board/components/TextEditorProviders";

export function Providers({ children }: PropsWithChildren) {

  return (
    <TextEditorProviders
      authEndpoint="/api/board/liveblocks-auth"
      resolveUsers={async ({ userIds }) => {
        const searchParams = new URLSearchParams(
          userIds.map((userId) => ["userIds", userId])
        );
        const response = await fetch(`/api/board/users?${searchParams}`);
        if (!response.ok) throw new Error("Problem resolving users");
        return response.json();
      }}
      resolveMentionSuggestions={async ({ text }) => {
        const response = await fetch(
          `/api/board/users/search?text=${encodeURIComponent(text)}`
        );
        if (!response.ok) throw new Error("Problem resolving mention suggestions");
        return response.json();
      }}
    >
      {children}
    </TextEditorProviders>
  );
}