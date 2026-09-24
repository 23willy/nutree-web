import { MemberSummary } from "@/board/types";
import { fetchMembers } from "@/board/hooks/useMembers";

const DIRECTORY_TTL_MS = 1000 * 60;

const directories = new Map<string, { at: number, members: Promise<MemberSummary[]> } >();

// GET board members with 60s promise cache
export function getMemberDirectory(boardId: string): Promise<MemberSummary[]> {
    const hit = directories.get(boardId);

    if (hit && Date.now() - hit.at < DIRECTORY_TTL_MS) {
        return hit.members;
    }

    const members = fetchMembers(boardId);
    directories.set(boardId, { at: Date.now(), members });

    members.catch(() => directories.delete(boardId));

    return members;
}
