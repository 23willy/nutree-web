import { AssignableRole, BoardRole, InviteRecord, MemberSummary } from "@/features/board/types";
import { errorKey } from "@/features/board/hooks/useBoards";
import { useCallback, useState } from "react";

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

// GET pending invites of the board, owner only
export async function fetchInvites(boardId: string): Promise<InviteRecord[]> {
    const response = await fetch(`/api/board/${boardId}/invites`);

    if (!response.ok) {
        throw new Error(await errorKey(response));
    }

    return response.json();
}

export async function inviteMember(boardId: string, email: string, role: AssignableRole): Promise<{ invite: InviteRecord, mailSent: boolean }> {
    const response = await fetch(`/api/board/${boardId}/invites`, {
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

export async function revokeInvite(boardId: string, inviteId: string): Promise<void> {
    const response = await fetch(`/api/board/${boardId}/invites/${inviteId}`, {
        method: "DELETE"
    });

    if (!response.ok) {
        throw new Error(await errorKey(response));
    }
}

// members, plus pending invites when the caller is the owner
export function useMembers(boardId: string, withInvites: boolean) {
    const [members, setMembers] = useState<MemberSummary[]>([]);
    const [invites, setInvites] = useState<InviteRecord[]>([]);
    const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
    const [error, setError] = useState<string | null>(null);

    const refresh = useCallback(async () => {
        setStatus("loading");
        setError(null);

       try {
           const [nextMembers, nextInvites] = await Promise.all([fetchMembers(boardId), withInvites ? fetchInvites(boardId) : []]);
           setMembers(nextMembers);
           setInvites(nextInvites);
           setStatus("ready");

       } catch (error) {
           setError(error instanceof Error ? error.message : "board.unknown");
           setStatus("error");
       }
    }, [boardId, withInvites]);

    return {
        members,
        invites,
        status,
        error,
        refresh
    }

}
