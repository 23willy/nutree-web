export const ROOM_NAMESPACE = "nutree:board";

const SEGMENT = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;

export function isValidRoomSegment(value: string): boolean {
    return SEGMENT.test(value);
}

export function buildRoomId(boardId: string): string {
    if (!isValidRoomSegment(boardId)) {
        throw new Error(`Invalid room reference: ${boardId}`);
    }

    return `${ROOM_NAMESPACE}:${boardId}`;
}

// roomId -> boardId
export function parseRoomId(roomId: string): { boardId: string } | null {
    const parts = roomId.split(":");

    if (parts.length !== 3) {
        return null;
    }

    const [namespace1, namespace2, boardId] = parts;

    if (`${namespace1}:${namespace2}` !== ROOM_NAMESPACE) {
        return null;
    }

    if (!isValidRoomSegment(boardId)) {
        return null;
    }

    return { boardId };
}