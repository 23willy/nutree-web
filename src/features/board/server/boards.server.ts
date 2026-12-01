import { AppwriteException, ID, Models, Query } from "node-appwrite";
import { BoardRecord, BoardRole, BoardSummary, MAX_MEMBERS, MAX_OWNED_BOARDS } from "@/features/board/types";
import { createServerTablesDB } from "@/features/auth/appwrite.server";
import { BOARDS_TABLE, DATABASE_ID, INVITES_TABLE, MEMBERS_TABLE, runTransaction } from "@/features/board/server/tablesdb.server";
import { BoardError } from "@/features/board/utils/errors";
import {createDocument, deleteDocument, notifyAccessChanged} from "@/features/board/collaboration.server";
import { accountName, getAccount } from "@/features/board/server/membership.server";

const MAX_BOARDS = 50;

function toBoardRecord(row: Models.DefaultRow): BoardRecord {
    return {
        $id: row.$id,
        $updatedAt: row.$updatedAt,
        ownerId: row.ownerId,
        title: row.title,
        description: row.description ?? "",
        wordCount: row.wordCount,
        characterCount: row.characterCount,
    }
}

export async function getBoard(boardId: string): Promise<BoardRecord> {
    try {
        const row = await createServerTablesDB().getRow({
            databaseId: DATABASE_ID,
            tableId: BOARDS_TABLE,
            rowId: boardId
        });

        return toBoardRecord(row);

    } catch (error) {
        if (error instanceof AppwriteException && error.code === 404) {
            throw new BoardError(404,"board.notFound");
        }
        throw error;
    }
}

export async function listBoardsForUser(userId: string): Promise<BoardSummary[]> {
    const tables = createServerTablesDB();

    const memberships = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: MEMBERS_TABLE,
        queries: [Query.equal("userId", userId), Query.limit(MAX_BOARDS)]
    });

    if (memberships.rows.length === 0) {
        return [];
    }

    const boardIds = memberships.rows.map(row => row.boardId as string);

    const boards = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: BOARDS_TABLE,
        queries: [Query.equal("$id", boardIds), Query.limit(MAX_BOARDS)]
    });

    const allMembers = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: MEMBERS_TABLE,
        queries: [Query.equal("boardId", boardIds), Query.limit(MAX_BOARDS * MAX_MEMBERS)]
    });

    const counts = new Map<string, number>();
    for (const row of allMembers.rows) {
        counts.set(row.boardId, (counts.get(row.boardId) ?? 0) + 1);
    }

    const roles = new Map<string, BoardRole>();
    for (const row of memberships.rows) {
        roles.set(row.boardId, row.role);
    }
    const summaries: BoardSummary[] = [];

    for (const row of boards.rows) {
        const board = toBoardRecord(row);
        const role = roles.get(board.$id);

        if (!role) {
            continue;
        }

        summaries.push({
            id: board.$id,
            title: board.title,
            description: board.description,
            role,
            wordCount: board.wordCount,
            memberCount: counts.get(board.$id) ?? 1,
            characterCount: board.characterCount,
            updatedAt: board.$updatedAt,
            ownerName: board.ownerId === userId ? "" : accountName(await getAccount(board.ownerId))
        })
    }

    return summaries;
}

// checks whether the board is among the owner's oldest allowed boards, so two creates at once can't both pass the limit.
async function isWithinBoardLimit(ownerId: string, boardId: string): Promise<boolean> {
    const oldest = await createServerTablesDB().listRows({
        databaseId: DATABASE_ID,
        tableId: BOARDS_TABLE,
        queries: [Query.equal("ownerId", ownerId), Query.orderAsc("$createdAt"), Query.orderAsc("$id"), Query.limit(MAX_OWNED_BOARDS)]
    });

    if (oldest.rows.length < MAX_OWNED_BOARDS) {
        return true;
    }

    return oldest.rows.some(row => row.$id === boardId);
}

export async function createBoard(ownerId: string, title: string, description = ""): Promise<BoardRecord> {

    const boardId = ID.unique();
    const memberId = ID.unique();

    await runTransaction([
        {
            action: "create",
            tableId: BOARDS_TABLE,
            rowId: boardId,
            data: {
                ownerId,
                title,
                description,
                wordCount: 0,
                characterCount: 0,
            }
        },
        {
            action: "create",
            tableId: MEMBERS_TABLE,
            rowId: memberId,
            data: {
                boardId,
                userId: ownerId,
                role: "owner",
                invitedBy: ownerId
            },
        }
    ]);

    try {
        const withinLimit = await isWithinBoardLimit(ownerId, boardId);

        if (!withinLimit) {
            throw new BoardError(409, "board.maxOwnedBoardsReached");
        }

        await createDocument(boardId, ownerId);

    } catch (error) {
        await runTransaction([
            {
                action: "delete",
                tableId: BOARDS_TABLE,
                rowId: boardId,
            },
            {
                action: "delete",
                tableId: MEMBERS_TABLE,
                rowId: memberId,
            }
        ]).catch(() => {});

        if (error instanceof BoardError) {
            throw error;
        }

        console.error("[boards] failed to create document:", error);
        throw new BoardError(502, "board.documentCreationFailed");
    }

    return getBoard(boardId);
}

export async function updateBoard(
    boardId: string,
    patch: Partial<Pick<BoardRecord, "title" | "description" | "wordCount" | "characterCount">>): Promise<BoardRecord> {

    try {
        const row = await createServerTablesDB().updateRow({
            databaseId: DATABASE_ID,
            tableId: BOARDS_TABLE,
            rowId: boardId,
            data: patch
        })

        return toBoardRecord(row);

    } catch (error) {
        if (error instanceof AppwriteException && error.code === 404) {
            throw new BoardError(404,"board.notFound");
        }
        throw error;
    }
}

export async function deleteBoard(boardId: string): Promise<void> {
    await deleteDocument(boardId);

    const tables = createServerTablesDB();

    const members = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: MEMBERS_TABLE,
        queries: [Query.equal("boardId", boardId), Query.limit(MAX_MEMBERS)]
    });

    const invites = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: INVITES_TABLE,
        queries: [Query.equal("boardId", boardId), Query.limit(MAX_MEMBERS)]
    });

    await runTransaction([
        ...members.rows.map(row => ({
            action: "delete" as const,
            tableId: MEMBERS_TABLE,
            rowId: row.$id,
        })),
        ...invites.rows.map(row => ({
            action: "delete" as const,
            tableId: INVITES_TABLE,
            rowId: row.$id,
        })),
        {
            action: "delete" as const,
            tableId: BOARDS_TABLE,
            rowId: boardId,
        }
    ]);

    await notifyAccessChanged(boardId, "")
}