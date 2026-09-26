import { AppwriteException, ID, Models, Query } from "node-appwrite";

import { createServerTablesDB } from "@/core/auth/appwrite.server";

import { AssignableRole, InviteRecord, MAX_MEMBERS, ReceivedInvite } from "@/board/types";
import { BOARDS_TABLE, DATABASE_ID, INVITES_TABLE } from "@/board/tablesdb.server";
import { BoardError } from "@/board/errors";
import { accountName, getAccount } from "@/board/membership.server";

const INVITE_TTL_MS = 1000 * 60 * 60 * 24 * 30;

const MAX_RECEIVED = 50;

function toInviteRecord(row: Models.DefaultRow): InviteRecord {
    return {
        $id: row.$id,
        boardId: row.boardId,
        email: row.email,
        role: row.role,
        invitedBy: row.invitedBy
    }
}

// invites created before this are expired
function cutoff(): string {
    return new Date(Date.now() - INVITE_TTL_MS).toISOString();
}

async function listInvites(queries: string[], limit: number): Promise<InviteRecord[]> {
    const invites = await createServerTablesDB().listRows({
        databaseId: DATABASE_ID,
        tableId: INVITES_TABLE,
        queries: [...queries, Query.greaterThan("$createdAt", cutoff()), Query.limit(limit)]
    });

    return invites.rows.map(toInviteRecord);
}

export function listBoardInvites(boardId: string): Promise<InviteRecord[]> {
    return listInvites([Query.equal("boardId", boardId)], MAX_MEMBERS);
}

export function listInvitesForEmail(email: string): Promise<InviteRecord[]> {
    return listInvites([Query.equal("email", email)], MAX_RECEIVED);
}

export async function getInvite(inviteId: string): Promise<InviteRecord | null> {
    try {
        const row = await createServerTablesDB().getRow({
            databaseId: DATABASE_ID,
            tableId: INVITES_TABLE,
            rowId: inviteId
        });

        return Date.now() - Date.parse(row.$createdAt) < INVITE_TTL_MS ? toInviteRecord(row) : null;

    } catch (error) {
        if (error instanceof AppwriteException && error.code === 404) {
            return null;
        }
        throw error;
    }
}

// drops the board's expired invites, frees the email for a new invite
export async function deleteExpiredInvites(boardId: string): Promise<void> {
    const expired = await createServerTablesDB().listRows({
        databaseId: DATABASE_ID,
        tableId: INVITES_TABLE,
        queries: [Query.equal("boardId", boardId), Query.lessThanEqual("$createdAt", cutoff()), Query.limit(MAX_MEMBERS)]
    });

    await Promise.all(expired.rows.map(row => deleteInvite(row.$id)));
}

export async function createInvite(boardId: string, email: string, role: AssignableRole, invitedBy: string): Promise<InviteRecord> {
    try {
        const row = await createServerTablesDB().createRow({
            databaseId: DATABASE_ID,
            tableId: INVITES_TABLE,
            rowId: ID.unique(),
            data: { boardId, email, role, invitedBy }
        });

        return toInviteRecord(row);

    } catch (error) {
        if (error instanceof AppwriteException && error.code === 409) {
            throw new BoardError(409, "board.inviteExists");
        }
        throw error;
    }
}

export async function deleteInvite(inviteId: string): Promise<void> {
    await createServerTablesDB().deleteRow({
        databaseId: DATABASE_ID,
        tableId: INVITES_TABLE,
        rowId: inviteId
    });
}

// joins invites with board title and inviter name
export async function toReceivedInvites(invites: InviteRecord[]): Promise<ReceivedInvite[]> {
    if (invites.length === 0) {
        return [];
    }

    const boards = await createServerTablesDB().listRows({
        databaseId: DATABASE_ID,
        tableId: BOARDS_TABLE,
        queries: [Query.equal("$id", invites.map(invite => invite.boardId)), Query.limit(MAX_RECEIVED)]
    });

    const titles = new Map(boards.rows.map(row => [row.$id, row.title as string]));

    return Promise.all(invites.filter(invite => titles.has(invite.boardId)).map(async invite => ({
        id: invite.$id,
        title: titles.get(invite.boardId) ?? "",
        role: invite.role,
        from: accountName(await getAccount(invite.invitedBy))
    })));
}
