import {serverEnv} from "@/features/auth/env.server";
import {createServerTablesDB} from "@/features/auth/appwrite.server";

export const DATABASE_ID = serverEnv.APPWRITE_DATABASE_ID;
export const BOARDS_TABLE = serverEnv.APPWRITE_BOARDS_TABLE_ID;
export const MEMBERS_TABLE = serverEnv.APPWRITE_BOARD_MEMBERS_TABLE_ID;
export const INVITES_TABLE = serverEnv.APPWRITE_BOARD_INVITES_TABLE_ID;
export const DOCUMENTS_TABLE = serverEnv.APPWRITE_BOARD_DOCUMENTS_TABLE_ID;

export interface Operation {
    action: "create" | "update" | "delete";
    tableId: string;
    rowId: string;
    data?: Record<string, unknown>;
}

export async function runTransaction(operations: Operation[]): Promise<void> {

    const tables = createServerTablesDB();
    const transaction = await tables.createTransaction();

    try {
        await tables.createOperations({
            transactionId: transaction.$id,
            operations: operations.map(operation => ({ ...operation, databaseId: DATABASE_ID }))
        });

        await tables.updateTransaction({
            transactionId: transaction.$id,
            commit: true
        });

    } catch (error) {
        await tables.updateTransaction({
            transactionId: transaction.$id,
            rollback: true
        }).catch(() => {});

        throw error;
    }
}