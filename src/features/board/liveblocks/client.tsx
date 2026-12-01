"use client";

import { useEffect, type ReactNode } from "react";
import { ClientSideSuspense, LiveblocksProvider, RoomProvider, useErrorListener, useEventListener, useMutation, useOthers, useSelf, useStorage, useStatus, useSyncStatus } from "@liveblocks/react/suspense";
import { useIsEditorReady, useLiveblocksExtension } from "@liveblocks/react-tiptap";
import type { Editor } from "@tiptap/react";

import { buildDocumentId } from "@/features/board/utils/documentId";
import { DocumentSpinner } from "@/features/board/primitives/Spinner";
import { buildIngredientNodes } from "@/features/board/tiptap/buildIngredientNodes";
import type { ParsedRecipe } from "@/features/recipe/types/recipeExport";

const NOT_ALLOWED = 4001;

type ConnectionState = { online: boolean; unsaved: boolean };
type OnlineUser = { id: string; name: string; color: string };

// one board, live: liveblocks provider on the auth route plus the board's room, spinner until it is connected
export function LiveBoard({ boardId, children }: { boardId: string; children: ReactNode }) {
    const documentId = buildDocumentId(boardId);

    return (
        <LiveblocksProvider authEndpoint="/api/board/liveblocks-auth">
            <RoomProvider id={documentId} initialPresence={{ cursor: null }} initialStorage={{ pendingImport: null }}>
                <ClientSideSuspense key={documentId} fallback={<DocumentSpinner />}>
                    {children}
                </ClientSideSuspense>
            </RoomProvider>
        </LiveblocksProvider>
    );
}

// tiptap extension that syncs one field of the board with live cursors: the body by default, "header" for the header strip
export function useCollaborationExtension(field = "default") {
    return useLiveblocksExtension({ field, comments: false, mentions: false });
}

// true once the editor holds the synced board content
export function useCollaborationReady(): boolean {
    return useIsEditorReady();
}

// the signed-in user's id as the board knows it
export function useSelfId(): string {
    return useSelf((me) => me.id);
}

// everyone else on the board, one entry per person even with several tabs open; re-renders only on join and leave
export function useOnlineUsers(): OnlineUser[] {
    const selfId = useSelfId();
    const others = useOthers((others) => others.map(({ id, info }) => ({ id, name: info.name, color: info.color })), sameUsers);

    return [...new Map(others.filter((user) => user.id !== selfId).map((user) => [user.id, user])).values()];
}

// calls onChange when the own access may have changed: the server refused the connection (removed) or someone changed the own role
export function useAccessChange(onChange: () => void) {
    const selfId = useSelfId();

    useErrorListener((error) => {
        if (error.context.type === "ROOM_CONNECTION_ERROR" && error.context.code === NOT_ALLOWED) {
            onChange();
        }
    });

    useEventListener(({ event, connectionId }) => {
        if (connectionId === -1 && event.type === "accessChanged" && event.userId === selfId) {
            onChange();
        }
    });
}

export function useConnectionState(): ConnectionState {
    const status = useStatus();
    const syncStatus = useSyncStatus();

    return { online: status === "connected", unsaved: syncStatus === "synchronizing" };
}

// appends a recipe that importRecipe left in storage, then clears it: only the writer tab with the lowest connection id does it, so it lands once
export function usePendingImport(editor: Editor | null, editable: boolean) {
    const pendingImport = useStorage((root) => root.pendingImport);
    const isReady = useIsEditorReady();
    const selfWriter = useSelf((me) => (me.canWrite ? me.connectionId : null)) ?? Infinity;
    const lowestOtherWriter = useOthers((others) => Math.min(...others.filter((other) => other.canWrite).map((other) => other.connectionId)));
    const clearPendingImport = useMutation(({ storage }) => storage.set("pendingImport", null), []);

    useEffect(() => {
        if (!editable || !editor || !isReady || !pendingImport || selfWriter > lowestOtherWriter) {
            return;
        }

        try {
            editor.chain().focus().insertContentAt(editor.state.doc.content.size, buildIngredientNodes(JSON.parse(pendingImport) as ParsedRecipe)).run();
        } catch {
            // malformed payload, discarded
        } finally {
            clearPendingImport();
        }
    }, [editable, editor, isReady, pendingImport, selfWriter, lowestOtherWriter, clearPendingImport]);
}

function sameUsers(a: OnlineUser[], b: OnlineUser[]): boolean {
    return a.length === b.length && a.every((user, index) => user.id === b[index].id && user.name === b[index].name && user.color === b[index].color);
}
