"use client";

import { ReactNode } from "react";
import { RoomProvider } from "@liveblocks/react/suspense";
import { ClientSideSuspense } from "@liveblocks/react";
import { DocumentSpinner } from "@/board/primitives/Spinner";

type Props = {
  roomId: string;
  children: ReactNode;
};

export function Room({ roomId, children }: Props) {
  return (
    <RoomProvider id={roomId} initialPresence={{ cursor: null }} initialStorage={{ pendingImport: null }}>
      <ClientSideSuspense key={roomId} fallback={<DocumentSpinner />}>
        {children}
      </ClientSideSuspense>
    </RoomProvider>
  );
}