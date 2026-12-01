import {BoardSummary} from "@/features/board/types";
import {useBoardStore} from "@/features/board/stores/BoardStore";
import {useEffect} from "react";

export async function errorKey(response: Response): Promise<string> {
    const body = await response.json().catch(() => null);
    return body?.error ?? "board.unknown";
}

export function boardErrorKey(error: unknown): string {
    return error instanceof Error && error.message.startsWith("board.") ? error.message : "board.unknown";
}

// GET /api/board - own boards + roles on em
async function fetchBoards(): Promise<BoardSummary[]> {
    const response = await fetch("/api/board");

    if (!response.ok) {
        throw new Error(await errorKey(response));
    }

    return response.json();
}

// fetch + status: loading -> ready -> error
export async function refreshBoards(): Promise<void> {
    const { status, setBoards, setStatus, setError } = useBoardStore.getState();

    if (status === "loading") {
        return;
    }

    if (status !== "ready") {
        setStatus("loading");
    }
    setError(null);

    try {
        setBoards(await fetchBoards());
        setStatus("ready");

    } catch (error) {
        console.warn("[useBoards] Failed to load boards:", error);
        if (status !== "ready") {
            setError(error instanceof Error ? error.message : "board.unknown");
            setStatus("error");
        }
    }
}

// initial load only
async function loadBoards(): Promise<void> {
    if (useBoardStore.getState().status !== "idle") return;

    await refreshBoards();
}

export async function createBoard(title: string, description?: string): Promise<BoardSummary> {
    const response = await fetch("/api/board", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description })
    });

    if (!response.ok) {
        throw new Error(await errorKey(response));
    }

    const board: BoardSummary = await response.json();
    useBoardStore.getState().addBoard(board);

    return board;
}

export type BoardDetails = Pick<BoardSummary, "title" | "description">;

// PATCH title and/or description, the store takes the returned row
export async function updateBoardDetails(boardId: string, details: Partial<BoardDetails>): Promise<BoardDetails> {
    const response = await fetch(`/api/board/${boardId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(details)
    });

    if (!response.ok) {
        throw new Error(await errorKey(response));
    }

    const patch: Omit<BoardSummary, "role" | "memberCount" | "ownerName"> = await response.json();
    useBoardStore.getState().updateBoard(boardId, patch);

    return { title: patch.title, description: patch.description };
}

export async function deleteBoard(boardId: string): Promise<void> {
    const response = await fetch(`/api/board/${boardId}`, {
        method: "DELETE"
    });

    if (!response.ok) {
        throw new Error(await errorKey(response));
    }

    useBoardStore.getState().removeBoard(boardId);
}

// keepalive so the save on leaving still lands
export async function saveBoardStats(boardId: string, stats: Pick<BoardSummary, "wordCount" | "characterCount">): Promise<void> {
    const response = await fetch(`/api/board/${boardId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(stats),
        keepalive: true
    });

    if (!response.ok) {
        throw new Error(await errorKey(response));
    }

    const patch: Omit<BoardSummary, "role" | "memberCount"> = await response.json();
    useBoardStore.getState().updateBoard(boardId, patch);
}

export function useBoards() {
    const boards = useBoardStore((state) => state.boards);
    const status = useBoardStore((state) => state.status);
    const error = useBoardStore((state) => state.error);

    useEffect(() => {
        void loadBoards();
    }, []);

    return {
        boards,
        status,
        error,
        refresh: refreshBoards,
        create: createBoard,
        updateDetails: updateBoardDetails,
        remove: deleteBoard,
    };
}