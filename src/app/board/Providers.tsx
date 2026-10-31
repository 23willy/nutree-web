"use client";

import type { PropsWithChildren } from "react";
import { LiveblocksUiConfig } from "@liveblocks/react-ui";
import { TextEditorProviders } from "@/board/components/TextEditorProviders";
import { useLiveblocksOverrides } from "@/board/hooks/useLiveblocksOverrides";
import {getMemberDirectory} from "@/board/memberDirectory";
import {userColorFromId} from "@/board/userColor";

export function Providers({ boardId, children }: PropsWithChildren<{ boardId: string }>) {
  const overrides = useLiveblocksOverrides();

  return (
    <TextEditorProviders
      authEndpoint="/api/board/liveblocks-auth"
      resolveUsers={async ({ userIds }) => {
          const members = new Map((await getMemberDirectory(boardId)).map((member) => [member.userId, member]));

          return userIds.map((userId) => {
              const member = members.get(userId);

              return member ? { name: member.name, color: userColorFromId(member.userId) } : undefined;
          });
      }}
      resolveMentionSuggestions={async ({ text }) => {
          const query = text.toLowerCase();
          const members = await getMemberDirectory(boardId);

          return members.filter((member) => member.name.toLowerCase().includes(query)).map((member) => member.userId);
      }}
    >
      <LiveblocksUiConfig overrides={overrides}>
        {children}
      </LiveblocksUiConfig>
    </TextEditorProviders>
  );
}