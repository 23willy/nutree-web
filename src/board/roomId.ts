export const ROOM_NAMESPACE = "nutree:board";

const SEGMENT = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/;

export interface RoomRef {
    ownerId: string;
    boardId: string;
}

export function isValidRoomSegment(value: string): boolean {
    return SEGMENT.test(value);
}

export function buildRoomId({ownerId, boardId}: RoomRef): string {
    if (!isValidRoomSegment(ownerId) || !isValidRoomSegment(boardId)) {
        throw new Error(`Invalid room reference: ${ownerId}/${boardId}`);
    }

    return `${ROOM_NAMESPACE}:${ownerId}:${boardId}`;
}

export function roomPrefixForOwner(ownerId: string): string {
    if (!isValidRoomSegment(ownerId)) {
        throw new Error(`Invalid room reference: ${ownerId}`);
    }

    return `${ROOM_NAMESPACE}:${ownerId}`;
}

export function parseRoomId(roomId: string): RoomRef | null {
    const parts = roomId.split(":");
    if (parts.length !== 4) {
        return null;
    }

    const [namespace1, namespace2, ownerId, boardId] = parts;

    if (`${namespace1}:${namespace2}` !== ROOM_NAMESPACE) {
        return null;
    }

    if (!isValidRoomSegment(ownerId) || !isValidRoomSegment(boardId)) {
        return null;
    }

    return { ownerId, boardId };
}

export function slugifyBoardTitle(title: string): string {
    return title
        .normalize("NFKD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 64);
}