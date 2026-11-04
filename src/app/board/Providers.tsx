"use client";

import type { PropsWithChildren } from "react";
import { TextEditorProviders } from "@/board/components/TextEditorProviders";

export function Providers({ children }: PropsWithChildren<{ boardId: string }>) {
    return (
        <TextEditorProviders authEndpoint="/api/board/liveblocks-auth">
            {children}
        </TextEditorProviders>
    );
}