import { AppwriteException, ID, Models, Query } from "node-appwrite";

import { createServerTablesDB } from "@/features/auth/appwrite.server";

import { AssignableRole, InviteRecord, MAX_MEMBERS, ReceivedInvite } from "@/features/board/types";
import { BOARDS_TABLE, DATABASE_ID, INVITES_TABLE } from "@/features/board/server/tablesdb.server";
import { BoardError } from "@/features/board/utils/errors";
import { accountName, getAccount } from "@/features/board/server/membership.server";
import {Mail} from "@/features/mail/mail.server";
import {renderInviteMail} from "@/features/mail/invite/InviteMail";
import {Locale, messagesFor} from "@/locales/registry";
import {createHash, randomBytes} from "node:crypto";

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

function hashToken(token: string): string {
    return createHash("sha256").update(token).digest("hex");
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

async function getInviteRow(inviteId: string): Promise<Models.DefaultRow | null> {
    try {
        const row = await createServerTablesDB().getRow({
            databaseId: DATABASE_ID,
            tableId: INVITES_TABLE,
            rowId: inviteId
        });

        return Date.now() - Date.parse(row.$createdAt) < INVITE_TTL_MS ? row : null;

    } catch (error) {
        if (error instanceof AppwriteException && error.code === 404) {
            return null;
        }
        throw error;
    }
}

export async function getInvite(inviteId: string): Promise<InviteRecord | null> {
    const row = await getInviteRow(inviteId);
    return row ? toInviteRecord(row) : null;
}

// returns invite when the token matches it - without: token when it was sent to this email - else:  null
export async function findOwnInvite(inviteId: string, token: string | undefined, email: string | undefined): Promise<InviteRecord | null> {
    const row = await getInviteRow(inviteId);

    if (!row) {
        return null;
    }

    if (token) {
        return row.tokenHash === hashToken(token) ? toInviteRecord(row) : null;
    }

    return email && row.email === email.toLowerCase() ? toInviteRecord(row) : null;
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

export async function createInvite(boardId: string, email: string, role: AssignableRole, invitedBy: string): Promise<{ invite: InviteRecord, token: string }> {
    const token = randomBytes(32).toString("base64url");

    try {
        const row = await createServerTablesDB().createRow({
            databaseId: DATABASE_ID,
            tableId: INVITES_TABLE,
            rowId: ID.unique(),
            data: { boardId, email, role, invitedBy, tokenHash: hashToken(token) }
        });

        return { invite: toInviteRecord(row), token };

    } catch (error) {
        if (error instanceof AppwriteException && error.code === 409) {
            throw new BoardError(409, "board.inviteExists");
        }
        throw error;
    }
}

type InviteMailInput = {
    to: string;
    link: string;
    inviter: string;
    role: AssignableRole;
    boardTitle: string;
    locale: Locale;
}

export async function inviteMail({ to, link, inviter, role, boardTitle, locale }: InviteMailInput): Promise<Mail> {
    const roleName = messagesFor(locale, "boards").access.roles[role];
    const { subject, html, text } = await renderInviteMail({ locale, inviter, role: roleName, boardTitle, link });

    return { to, subject, text, html };
}

export async function deleteInvite(inviteId: string): Promise<void> {
    await createServerTablesDB().deleteRow({
        databaseId: DATABASE_ID,
        tableId: INVITES_TABLE,
        rowId: inviteId
    });
}

export async function deleteInvitesOf(email: string, userId: string): Promise<void> {
    const invites = await createServerTablesDB().listRows({
        databaseId: DATABASE_ID,
        tableId: INVITES_TABLE,
        queries: [Query.or([Query.equal("email", email), Query.equal("invitedBy", userId)]), Query.limit(MAX_RECEIVED)]
    });

    for (const row of invites.rows) {
        await deleteInvite(row.$id);
    }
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
