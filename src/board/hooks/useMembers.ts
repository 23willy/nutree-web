import { BoardRole, MemberSummary } from "@/board/types";
import { errorKey } from "@/board/hooks/useBoards";
import { useCallback, useState } from "react";

export type AssignableRole = Exclude<BoardRole, "owner">;

// GET every member of the board
export async function fetchMembers(boardId: string): Promise<MemberSummary[]> {
    const response = await fetch(`/api/board/${boardId}/members`);

    if (!response.ok) {
        throw new Error(await errorKey(response));
    }

    return response.json();
}

// GET own role on a specific board
export async function fetchOwnRole(boardId: string): Promise<BoardRole> {
    const response = await fetch(`/api/board/${boardId}/role`);

    if (!response.ok) {
        throw new Error(await errorKey(response));
    }

    const { role } = await response.json();
    return role;
}

export async function inviteMember(boardId: string, email: string, role: AssignableRole): Promise<MemberSummary> {
    const response = await fetch(`/api/board/${boardId}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role })
    });

    if (!response.ok) {
        throw new Error(await errorKey(response));
    }

    return response.json();
}

export async function changeMemberRole(boardId: string, userId: string, role: AssignableRole): Promise<MemberSummary> {
    const response = await fetch(`/api/board/${boardId}/members/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role })
    });

    if (!response.ok) {
        throw new Error(await errorKey(response));
    }

    return response.json();

}

export async function removeBoardMember(boardId: string, userId: string): Promise<void> {
    const response = await fetch(`/api/board/${boardId}/members/${userId}`, {
        method: "DELETE"
    });

    if (!response.ok) {
        throw new Error(await errorKey(response));
    }

}

export function useMembers(boardId: string) {
    const [members, setMembers] = useState<MemberSummary[]>([]);
    const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
    const [error, setError] = useState<string | null>(null);

    const refresh = useCallback(async () => {
        setStatus("loading");
        setError(null);

       try {
           setMembers(await fetchMembers(boardId));
           setStatus("ready");

       } catch (error) {
           setError(error instanceof Error ? error.message : "board.unknown");
           setStatus("error");
       }
    }, [boardId]);

    return {
        members,
        status,
        error,
        refresh
    }

}
