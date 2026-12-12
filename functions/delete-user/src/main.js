import { Client, Query, TablesDB } from "node-appwrite";

const DATABASE_ID = process.env.APPWRITE_DATABASE_ID;
const BOARDS_TABLE = process.env.APPWRITE_BOARDS_TABLE_ID;
const MEMBERS_TABLE = process.env.APPWRITE_BOARD_MEMBERS_TABLE_ID;
const INVITES_TABLE = process.env.APPWRITE_BOARD_INVITES_TABLE_ID;
const DOCUMENTS_TABLE = process.env.APPWRITE_BOARD_DOCUMENTS_TABLE_ID;
const MAX_ROWS = 100;

const client = new Client()
    .setEndpoint(process.env.APPWRITE_FUNCTION_API_ENDPOINT)
    .setProject(process.env.APPWRITE_FUNCTION_PROJECT_ID);
const tables = new TablesDB(client);

export default async function deleteUser({ req, res, log }) {
    if (req.headers["x-appwrite-trigger"] !== "event") {
        return res.json({ ok: false }, 403);
    }

    const user = req.bodyJson;
    client.setKey(req.headers["x-appwrite-key"]);

    const ownedBoards = await listRows(BOARDS_TABLE, Query.equal("ownerId", user.$id));

    for (const board of ownedBoards) {
        await deleteBoard(board.$id);
    }

    const memberships = await deleteRows(MEMBERS_TABLE, Query.equal("userId", user.$id));

    for (const membership of memberships) {
        await notifyAccessChanged(membership.boardId);
    }

    await deleteRows(INVITES_TABLE, Query.equal("email", user.email.toLowerCase()));
    await deleteRows(INVITES_TABLE, Query.equal("invitedBy", user.$id));

    log("cleaned up user " + user.$id);
    return res.json({ ok: true });
}

async function listRows(tableId, query) {
    const result = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId,
        queries: [query, Query.limit(MAX_ROWS)]
    });

    return result.rows;
}

async function deleteRow(tableId, rowId) {
    try {
        await tables.deleteRow({ databaseId: DATABASE_ID, tableId, rowId });

    } catch (exception) {
        if (exception.code !== 404) {
            throw exception;
        }
    }
}

async function deleteRows(tableId, query) {
    const rows = await listRows(tableId, query);

    for (const row of rows) {
        await deleteRow(tableId, row.$id);
    }

    return rows;
}

async function deleteBoard(boardId) {
    await deleteRow(DOCUMENTS_TABLE, boardId);
    await deleteRows(MEMBERS_TABLE, Query.equal("boardId", boardId));
    await deleteRows(INVITES_TABLE, Query.equal("boardId", boardId));
    await deleteRow(BOARDS_TABLE, boardId);
    await notifyAccessChanged(boardId);
}

async function notifyAccessChanged(boardId) {
    try {
        await fetch(process.env.COLLABORATION_URL + "/access-changed", {
            method: "POST",
            headers: { Authorization: "Bearer " + process.env.COLLABORATION_INTERNAL_SECRET },
            body: JSON.stringify({ boardId })
        });

    } catch (exception) {
        console.error("failed to notify access change for board " + boardId + ": " + exception);
    }
}
