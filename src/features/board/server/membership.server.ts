import { AppwriteException, ID, Models, Query } from "node-appwrite";

import {createServerTablesDB, createServerUsers} from "@/features/auth/appwrite.server";

import {BoardRole, MemberRecord, MAX_MEMBERS, MemberSummary} from "@/features/board/types";
import { DATABASE_ID, MEMBERS_TABLE } from "@/features/board/server/tablesdb.server";
import { BoardError } from "@/features/board/utils/errors";

const ACCOUNT_TTL_MS = 1000 * 60;

const accounts = new Map<string, { at: number; value: { name: string; email: string } | null }>();


function toMemberRecord(row: Models.DefaultRow): MemberRecord {
    return {
        $id: row.$id,
        boardId: row.boardId,
        userId: row.userId,
        role: row.role,
        invitedBy: row.invitedBy
    }
}

// appwrite account + ttl cache
export async function getAccount(userId: string): Promise<{name: string, email: string} | null> {
    const hit = accounts.get(userId);

    if (hit && Date.now() - hit.at < ACCOUNT_TTL_MS) {
        return hit.value;
    }

    const account = await createServerUsers().get({ userId }).catch(() => null);
    const value = account ? { name: account.name, email: account.email } : null;

    accounts.set(userId, { at: Date.now(), value });

    return value;
}

export async function listMembers(boardId: string): Promise<MemberRecord[]> {
    const members = await createServerTablesDB().listRows({
        databaseId: DATABASE_ID,
        tableId: MEMBERS_TABLE,
        queries: [Query.equal("boardId", boardId), Query.limit(MAX_MEMBERS)]
    });

    return members.rows.map(toMemberRecord);
}

// display name with email prefix fallback
export function accountName(account: { name: string, email: string } | null): string {
    return account?.name || account?.email.split("@")[0] || "";
}

// member rows + accounts, emails only for the owner
export async function listMemberSummaries(boardId: string, withEmail: boolean): Promise<MemberSummary[]> {
    const members = await listMembers(boardId);

    return Promise.all(members.map(async member => {
        const account = await getAccount(member.userId);

        return {
            userId: member.userId,
            name: accountName(account),
            email: withEmail ? account?.email ?? "" : "",
            role: member.role
        }
    }));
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
        throw new BoardError(404,"board.memberNotFound");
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
        throw new BoardError(404,"board.memberNotFound");
    }

    await createServerTablesDB().deleteRow({
        databaseId: DATABASE_ID,
        tableId: MEMBERS_TABLE,
        rowId: membership.$id
    });
}