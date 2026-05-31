"use client";

import type { PropsWithChildren } from "react";
import { TextEditorProviders } from "@/board/components/TextEditorProviders";
import { useAuthStore } from "@/core/auth/stores/AuthStore";

export function Providers({ children }: PropsWithChildren) {
  const user = useAuthStore((s) => s.current);

  return (
    <TextEditorProviders
      authEndpoint={async () => {
        const res = await fetch("/api/board/liveblocks-auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: user?.$id ?? `guest-${Math.random().toString(36).slice(2, 8)}`,
            name: user?.name ?? "Guest",
            avatar: "",
          }),
        });
        return res.json();
      }}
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