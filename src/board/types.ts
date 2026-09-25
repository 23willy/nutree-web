// board roles - matching appwrite roles
export type BoardRole = "owner" | "editor" | "viewer";

// numeric order to prevent "===" rank comparisons -> scalability with potential more ranks
export const ROLE_RANK: Record<BoardRole, number> = {
    owner: 2,
    editor: 1,
    viewer: 0,
}

// board row - matching appwrite db boards
export interface BoardRecord {
    $id: string;
    $updatedAt: string;
    ownerId: string;
    title: string;
    description: string;
    wordCount: number;
    characterCount: number;
}

// member row - unique, a members access to a board
export interface MemberRecord {
    $id: string;
    boardId: string;
    userId: string;
    role: BoardRole;
    invitedBy: string;
}

// board summary - board row + join with members role and member count
export interface BoardSummary {
    id: string;
    title: string;
    description: string;
    role: BoardRole;
    wordCount: number;
    memberCount: number;
    characterCount: number;
    updatedAt: string; // why now string and not number?
}

// member summary - member data + join with the role
export interface MemberSummary {
    userId: string;
    name: string;
    email: string;
    role: BoardRole;
}

export const MAX_MEMBERS = 100;

export const MAX_OWNED_BOARDS = 3;
