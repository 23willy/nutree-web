import {Account, AppwriteException, Query, TablesDB} from "node-appwrite";
import {Client} from "node-appwrite";
import {buildDocumentId, DOCUMENT_NAMESPACE, isValidBoardId} from "@/features/board/utils/documentId";
import {IncomingMessage} from "node:http";
import {timingSafeEqual} from "node:crypto";
import {BoardRole} from "@/features/board/types";
import {
    beforeHandleAwarenessPayload,
    fetchPayload,
    onAuthenticatePayload,
    onRequestPayload,
    storePayload,
    Server
} from "@hocuspocus/server";
import {userColorFromId} from "@/features/board/utils/userColor";
import {Database} from "@hocuspocus/extension-database";
import {normalizeDisplayName} from "@/features/auth/utils/normalizeDisplayName";

interface Context {
    userId: string;
    name: string;
    role: BoardRole;
}

function required(name: string): string {
    const value = process.env[name];

    if (!value) {
        throw new Error(`Missing environment variable ${name}`);
    }

    return value;
}

const ENDPOINT = required("NEXT_PUBLIC_APPWRITE_ENDPOINT");
const PROJECT_ID = required("NEXT_PUBLIC_APPWRITE_PROJECT_ID");
const DATABASE_ID = required("APPWRITE_DATABASE_ID");
const MEMBERS_TABLE = required("APPWRITE_BOARD_MEMBERS_TABLE_ID");
const DOCUMENTS_TABLE = required("APPWRITE_BOARD_DOCUMENTS_TABLE_ID");
const SECRET = Buffer.from(`Bearer ${required("COLLABORATION_INTERNAL_SECRET")}`);
const PORT = Number(process.env.COLLABORATION_PORT ?? 1234);

const tables = new TablesDB(new Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID).setKey(required("APPWRITE_COLLABORATION_KEY")));

function boardIdOf(documentName:string): string {
    const prefix = `${DOCUMENT_NAMESPACE}:`;
    const boardId = documentName.startsWith(prefix) ? documentName.slice(prefix.length) : "";

    if (!isValidBoardId(boardId)) {
        throw new Error("Invalid document name");
    }

    return boardId;
}

function isNotFound(error: unknown): boolean {
    return error instanceof AppwriteException && error.code === 404;
}

function isInternal(request: IncomingMessage): boolean {
    const given = Buffer.from(request.headers.authorization ?? "");

    return given.length === SECRET.length && timingSafeEqual(given, SECRET);
}

async function readJson(request: IncomingMessage): Promise<unknown> {
    let body = "";

    for await (const chunk of request) {
        body += chunk;
    }

    return JSON.parse(body);
}

async function authenticate({ token, documentName, connectionConfig }: onAuthenticatePayload<Context>): Promise<Context> {
    const boardId = boardIdOf(documentName);
    const user = await new Account(new Client().setEndpoint(ENDPOINT).setProject(PROJECT_ID).setJWT(token)).get();

    const membership = await tables.listRows({
        databaseId: DATABASE_ID,
        tableId: MEMBERS_TABLE,
        queries: [Query.equal("boardId", boardId), Query.equal("userId", user.$id), Query.limit(1)]
    });

    const role = membership.rows[0]?.role as BoardRole | undefined;

    if (!role) {
        throw new Error("Not a member of this board");
    }

    connectionConfig.readOnly = role === "viewer";

    return {
        userId: user.$id,
        name: normalizeDisplayName(user.name),
        role
    }
}

async function fetchState({ documentName }: fetchPayload<Context>): Promise<Uint8Array | null> {
    try {
        const row = await tables.getRow({ databaseId: DATABASE_ID, tableId: DOCUMENTS_TABLE, rowId: boardIdOf(documentName) });

        return row.state ? Buffer.from(row.state, "base64") : null;

    } catch (error) {
        if (isNotFound(error)) {
            return null;
        }

        throw error;
    }
}

async function storeState({ documentName, state }: storePayload<Context>): Promise<void> {
    try {
        await tables.updateRow({ databaseId: DATABASE_ID, tableId: DOCUMENTS_TABLE, rowId: boardIdOf(documentName), data: { state: state.toString("base64") } });
    } catch (error) {
        if (!isNotFound(error)) {
            throw error;
        }
    }
}

async function stampAwareness({ context, states}: beforeHandleAwarenessPayload<Context>): Promise<void> {
    if (!context) {
        return;
    }

    for (const state of states.values()) {
        state.user = {
            id: context.userId,
            name: context.name,
            color: userColorFromId(context.userId),
            canWrite: context.role !== "viewer"
        }
    }
}

async function handleRequest({ request, response, instance }: onRequestPayload): Promise<void> {
    if (request.method !== "POST" || request.url !== "/access-changed") {
        return;
    }

    if (!isInternal(request)) {
        response.writeHead(401).end();
        return Promise.reject();
    }

    try {
        const { boardId } = await readJson(request) as { boardId?: unknown };

        if (typeof boardId !== "string") {
            throw new Error("Missing board id");
        }

        instance.closeConnections(buildDocumentId(boardId));
        response.writeHead(204).end();

    } catch {
        response.writeHead(400).end();
    }

    return Promise.reject();
}

const server = new Server<Context>({
    name: "nutree-collaboration",
    port: PORT,
    quiet: true,
    extensions: [ new Database({ fetch: fetchState, store: storeState }) ],
    onAuthenticate: authenticate,
    beforeHandleAwareness: stampAwareness,
    onRequest: handleRequest
});

server.listen().then(() => console.log(`[collaboration] listening on port ${PORT}`))