import { RoomPermissions } from "@liveblocks/node";
import { BoardRole } from "@/board/types";

export function permissionsForRole(role: BoardRole): RoomPermissions {
    if (role === "owner" || role === "editor") {
        return ["*:write"];
    }

    return ["*:read"];
}