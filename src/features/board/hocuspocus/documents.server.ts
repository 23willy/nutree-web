import {isValidBoardId} from "@/features/board/utils/documentId";
import {createServerTablesDB} from "@/features/auth/appwrite.server";
import {DATABASE_ID, DOCUMENTS_TABLE} from "@/features/board/server/tablesdb.server";
import {AppwriteException} from "node-appwrite";
import {serverEnv} from "@/features/auth/env.server";

function documentRowId(boardId: string): string {
    if (!isValidBoardId(boardId)) {
        throw new Error('Invalid boardId: '+ boardId);
    }

    return boardId;

}

export async function createDocument(boardId: string): Promise<void> {
    await createServerTablesDB().createRow({
        databaseId: DATABASE_ID,
        tableId: DOCUMENTS_TABLE,
        rowId: documentRowId(boardId),
        data: { state: null }
    });
}

export async function setAccess(): Promise<void> {}

export async function deleteDocument(boardId: string): Promise<void> {
    try {
        await createServerTablesDB().deleteRow({
            databaseId: DATABASE_ID,
            tableId: DOCUMENTS_TABLE,
            rowId: documentRowId(boardId)
        });

    } catch (error) {
        if (error instanceof AppwriteException && error.code === 404) {
            return;
        }

        throw error;
    }
}

export async function notifyAccessChanged(boardId: string): Promise<void> {
    await fetch(`${serverEnv.COLLABORATION_URL}/access-changed`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${serverEnv.COLLABORATION_INTERNAL_SECRET}` },
        body: JSON.stringify({ boardId})
    })
        .then((response) => {
            if (!response.ok) {
                throw new Error("status "+response.status);
            }
        })
        .catch((error) => console.error("[collaboration] failed to notify access change: " + error));
}