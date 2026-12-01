import {BoardSummary} from "@/features/board/types";
import {create} from "zustand";

export type BoardStatus = "idle" | "loading" | "ready" | "error";

interface BoardStoreState {
    boards: BoardSummary[];
    status: BoardStatus;
    error: string | null;

    setBoards: (boards: BoardSummary[]) => void;
    addBoard: (board: BoardSummary) => void;
    updateBoard: (id: string, patch: Partial<Omit<BoardSummary, "id">>) => void;
    removeBoard: (id: string) => void;
    setStatus: (status: BoardStatus) => void;
    setError: (error: string | null) => void;
    reset: () => void;
}

export const useBoardStore = create<BoardStoreState>()((set) => ({
    boards: [],
    status: "idle",
    error: null,

    setBoards: (boards) => set({ boards}),
    addBoard: (board) =>
        set((state) => ({ boards: [...state.boards, board] })),
    updateBoard: (id, patch) =>
        set((state) => ({
            boards: state.boards.map((b) =>
                b.id === id ? { ...b, ...patch } : b
            ),
        })),
    removeBoard: (id) =>
        set((state) => ({
            boards: state.boards.filter((b) => b.id !== id),
        })),
    setStatus: (status) => set({ status }),
    setError: (error) => set({ error }),
    reset: () => set({ boards: [], status: "idle", error: null }),
}));