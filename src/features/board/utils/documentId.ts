export const DOCUMENT_NAMESPACE = "nutree:board";

const BOARD_ID = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;

// true when the value is safe as a board id inside a document id: no colons, spaces or wildcards, at most 64 characters
export function isValidBoardId(value: string): boolean {
    return BOARD_ID.test(value);
}

// the collaboration document id of a board ("nutree:board:<boardId>"); throws on an unsafe board id so it never reaches liveblocks
export function buildDocumentId(boardId: string): string {
    if (!isValidBoardId(boardId)) {
        throw new Error(`Invalid board id: ${boardId}`);
    }

    return `${DOCUMENT_NAMESPACE}:${boardId}`;
}
