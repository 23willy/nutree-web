import { parseRoomId, roomPrefixForOwner } from "@/board/roomId";

export type BoardAccess = "write" | "read" | "none";

export interface RoomGrant {
    pattern: string;
    access: Exclude<BoardAccess, "none">;
}

export interface BoardAccessResolver {
    grantsFor(userId: string): Promise<RoomGrant[]>;
    accessFor(userId: string, roomId: string): Promise<BoardAccess>;
}

/** @Claude
 * Phase 1: a user owns exactly the rooms under their own prefix. Nothing is shared,
 * so no board records are needed yet.
 *
 * Phase 2 (membership): replace this object with a resolver backed by the board store
 * — grantsFor() returns one entry per board the user is a member of, accessFor() reads
 * that member's role. Nothing outside this file changes.
 *
 * Note: access-token grants are cached client-side (~1h), so revoking access here is
 * not immediate. When you build "kick user", switch to ID tokens (identifyUser +
 * room usersAccesses), which revoke on the next server round-trip.
 */

export const ownerOnlyAccess: BoardAccessResolver = {
    async grantsFor(userId) {
        return [{ pattern: `${roomPrefixForOwner(userId)}:*`, access: "write" }];
    },

    async accessFor(userId, roomId) {
        const ref = parseRoomId(roomId);

        if (!ref) {
            return "none";
        }

        return ref.ownerId === userId ? "write": "none"

    }
}

export const boardAccess: BoardAccessResolver = ownerOnlyAccess;