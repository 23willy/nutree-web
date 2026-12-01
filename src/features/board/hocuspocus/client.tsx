"use client";

import {
    HocuspocusProvider,
    HocuspocusProviderWebsocket,
    type onStatusParameters,
    WebSocketStatus
} from "@hocuspocus/provider";
import {
    createContext,
    type ReactNode,
    useContext,
    useEffect, useEffectEvent,
    useMemo,
    useState
} from "react";
import {buildDocumentId} from "@/features/board/utils/documentId";
import {DocumentSpinner} from "@/features/board/primitives/Spinner";
import {Extension} from "@tiptap/core";
import CollaborationCaret from "@tiptap/extension-collaboration-caret";
import Collaboration from "@tiptap/extension-collaboration";
import type {Editor} from "@tiptap/react";
import {buildIngredientNodes} from "@/features/board/tiptap/buildIngredientNodes";
import type {ParsedRecipe} from "@/features/recipe/types/recipeExport";
import {useRouter} from "next/navigation";

export const BOARD_MAP = "board";
export const PENDING_IMPORT = "pendingImport";
const RECONNECT_MAX_DELAY = 5_000;

type OnlineUser = { id: string; name: string; color: string };
type PresenceUser = OnlineUser & { canWrite: boolean };
type Session = { provider: HocuspocusProvider; selfId: string };
type ConnectionState = { online: boolean; unsaved: boolean }

const SessionContext = createContext<Session | null>(null);

export const COLLABORATION_SOCKET_URL = process.env.NEXT_PUBLIC_COLLABORATION_SOCKET_URL ?? "ws://localhost:1234";

// fresh appwrite jwt, on failure -> empty token -> server will refuse
export async function fetchCollaborationToken(): Promise<{ token: string; userId: string }> {
    const response = await fetch("/api/board/collaboration-token", { method: "POST" });

    return response.ok ? response.json() : { token: "", userId: "" };
}

// hocuspocus connection with a fresh token per connect
export function LiveBoard({ boardId, children }: { boardId: string; children: ReactNode }) {
    const router = useRouter();
    const documentId = buildDocumentId(boardId);
    const [session, setSession] = useState<Session | null>(null);

    useEffect(() => {
        let selfId = "";
        let hasSynced = false;

        const socket = new HocuspocusProviderWebsocket({ url: COLLABORATION_SOCKET_URL, maxDelay: RECONNECT_MAX_DELAY });

        const provider = new HocuspocusProvider({
            websocketProvider: socket,
            name: documentId,
            token: async () => {
                const { token, userId } = await fetchCollaborationToken();
                selfId = userId;
                return token;
            },
            onSynced: () => {
                if (!hasSynced) {
                    hasSynced = true;
                    setSession({ provider, selfId });
                }
            },
            onAuthenticationFailed: () => {
                if (!hasSynced) {
                    router.refresh();
                }
            }
        });

        provider.attach();

        return () => {
            setSession(null);
            provider.destroy();
            socket.destroy();
            provider.document.destroy();
        }
    }, [documentId, router])

    if (!session) {
        return <DocumentSpinner></DocumentSpinner>
    }

    return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>
}

// tiptap extension syncing a field with live carets
export function useCollaborationExtension(field = "default") {
    const { provider, selfId } = useSession();

    return useMemo(() => Extension.create({
        name: "liveCollaboration",
        addExtensions: () => [
            Collaboration.configure({ document: provider.document, field }),
            CollaborationCaret.configure({ provider, user: { id: selfId }})
        ]
    }), [provider, selfId, field]);
}

// always returns true but required by liveblocks
export function useCollaborationReady(): boolean {
    return true;
}

export function useSelfId(): string {
    return useSession().selfId;
}

// other users online on the board
export function useOnlineUsers(): OnlineUser[] {
    const { provider, selfId } = useSession();
    const [users, setUsers] = useState(() => onlineUsersOf(provider, selfId));

    useEffect(() => {
        const update = () => setUsers(onlineUsersOf(provider, selfId));

        provider.awareness?.on("change", update);
        return () => provider.awareness?.off("change", update);
    }, [provider, selfId]);

    return users;
}

// access change -> server closes connection -> reconnect with fresh token
export function useAccessChange(onChange: () => void) {
    const { provider } = useSession();
    const handle = useEffectEvent(onChange);

    useEffect(() => {
        const listener = () => handle();

        provider.on("authenticationFailed", listener);
        provider.on("authenticated", listener);

        return () => {
            provider.off("authenticationFailed", listener);
            provider.off("authenticated", listener);
        }
    }, [provider]);
}

// connection to documentProvider -> feeds offline notice
export function useConnectionState(): ConnectionState {
    const { provider } = useSession();
    const [online, setOnline] = useState(() => provider.configuration.websocketProvider.status === WebSocketStatus.Connected);
    const [unsaved, setUnsaved] = useState(() => provider.hasUnsyncedChanges);

    useEffect(() => {
        const onStatus = ({ status }: onStatusParameters) => setOnline(status === WebSocketStatus.Connected);
        const onUnsyncedChanges = () => setUnsaved(() => provider.hasUnsyncedChanges);

        provider.on("status", onStatus);
        provider.on("unsyncedChanges", onUnsyncedChanges);

        return () => {
            provider.off("status", onStatus);
            provider.off("unsyncedChanges", onUnsyncedChanges);
        }
    }, [provider]);

    return { online, unsaved }
}

// appends a pending recipe -> clears it
export function usePendingImport(editor: Editor | null, editable: boolean) {
    const { provider } = useSession();

    useEffect(() => {
        if (!editor || !editable) {
            return;
        }

        const board = provider.document.getMap<string>(BOARD_MAP);

        const importPending = () => {
            const pending = board.get(PENDING_IMPORT);

            if (!pending || !isLowestWriter(provider)) {
                return;
            }

            board.delete(PENDING_IMPORT);

            try {
                const recipe = JSON.parse(pending) as ParsedRecipe;
                const nodes = buildIngredientNodes(recipe);

                editor.chain().focus().insertContentAt(editor.state.doc.content.size, nodes).run();
            } catch {
                // discard malformed payload
            }
        }

        const initialImport = setTimeout(importPending);
        board.observe(importPending);
        provider.awareness?.on("change", importPending);

        return () => {
            clearTimeout(initialImport)
            board.unobserve(importPending);
            provider.awareness?.off("change", importPending);
        }

    }, [editor, editable, provider]);
}

function useSession(): Session {
    const session = useContext(SessionContext);

    if (!session) {
        throw new Error("[collaboration - client] collaboration hooks need a LiveBoard around them");
    }

    return session;
}

function onlineUsersOf(provider: HocuspocusProvider, selfId: string): OnlineUser[] {
    const users = new Map<string, OnlineUser>();

    for (const state of provider.awareness?.getStates().values() ?? []) {
        const user = state.user as PresenceUser | undefined;

        if (user?.id && user.id !== selfId) {
            users.set(user.id, { id: user.id, name: user.name, color: user.color });
        }
    }

    return [...users.values()];
}

function isLowestWriter(provider: HocuspocusProvider): boolean {
    const awareness = provider.awareness;

    if (!awareness) {
        return false;
    }

    for (const [clientId, state] of awareness.getStates()) {
        const user = state.user as PresenceUser | undefined;

        if (user?.canWrite && clientId < awareness.clientID) {
            return false;
        }
    }

    return true;
}

