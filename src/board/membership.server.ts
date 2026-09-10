import { AppwriteException, ID, Models, Query } from "node-appwrite";

import { createServerTablesDB } from "@/core/auth/appwrite.server";

import { BoardRole, MemberRecord } from "@/board/types";
import { DATABASE_ID, MEMBERS_TABLE } from "@/board/tablesdb.server";
import { BoardError } from "@/board/errors";

const MAX_MEMBERS = 1000;

function toMemberRecord(row: Models.DefaultRow): MemberRecord {
    return {
        $id: row.$id,
        boardId: row.boardId,
        userId: row.userId,
        role: row.role,
        invitedBy: row.invitedBy
    }
}

export async function getMembership(boardId: string, userId: string): Promise<MemberRecord | null> {
    const membership = await createServerTablesDB().listRows({
        databaseId: DATABASE_ID,
        tableId: MEMBERS_TABLE,
        queries: [Query.equal("boardId", boardId), Query.equal("userId", userId), Query.limit(1)]
    });

    if (membership.rows.length === 0) {
        return null;
    }

    return toMemberRecord(membership.rows[0]);
}

export async function listMembers(boardId: string): Promise<MemberRecord[]> {
    const members = await createServerTablesDB().listRows({
        databaseId: DATABASE_ID,
        tableId: MEMBERS_TABLE,
        queries: [Query.equal("boardId", boardId), Query.limit(MAX_MEMBERS)]
    });

    return members.rows.map(toMemberRecord);
}

export async function addMember(boardId: string, userId: string, role: BoardRole, invitedBy: string): Promise<MemberRecord> {
    try {
        const row = await createServerTablesDB().createRow({
           databaseId: DATABASE_ID,
           tableId: MEMBERS_TABLE,
           rowId: ID.unique(),
           data: {
               boardId,
               userId,
               role,
               invitedBy
           }
        });

        return toMemberRecord(row);

    } catch (error) {
        if (error instanceof AppwriteException && error.code === 409) {
            throw new BoardError(409,"board.memberAlreadyExists");
        }
        throw error;
    }
}

export async function updateRole(boardId: string, userId: string, role: BoardRole): Promise<MemberRecord> {
    const membership = await getMembership(boardId, userId);

    if (!membership) {
        throw new BoardError(404,"board.userNotFound");
    }

    const row = await createServerTablesDB().updateRow({
        databaseId: DATABASE_ID,
        tableId: MEMBERS_TABLE,
        rowId: membership.$id,
        data: { role }
    });

    return toMemberRecord(row);
}

export async function removeMember(boardId: string, userId: string): Promise<void> {
    const membership = await getMembership(boardId, userId);

    if (!membership) {
        throw new BoardError(404,"board.userNotFound");
    }

    await createServerTablesDB().deleteRow({
        databaseId: DATABASE_ID,
        tableId: MEMBERS_TABLE,
        rowId: membership.$id
    });
}