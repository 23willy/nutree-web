import {after, NextRequest, NextResponse} from "next/server";

import { notifyAccessChanged, setAccess } from "@/features/board/collaboration.server";
import { BoardRole, MemberSummary, ROLE_RANK } from "@/features/board/types";
import { BoardError, boardErrorResponse } from "@/features/board/utils/errors";
import { updateRoleSchema } from "@/features/board/board.schemas";
import {getMembership, removeMember, updateRole } from "@/features/board/server/membership.server";
import {parseId, requireBoardRole, requireSessionUser} from "@/features/board/server/authorize.server";

import {createServerUsers } from "@/features/auth/appwrite.server";
import {boardRateLimit} from "@/features/board/server/boardRateLimit.server";

const MEMBERSHIP_LIMIT = 60;
const MEMBERSHIP_WINDOW_MS = 60 * 60 * 1000;

async function syncAccess(boardId: string, userId: string, role: BoardRole | null): Promise<void> {
    try {
        await setAccess(boardId, userId, role);

    } catch (error) {
        console.error("[api/board/members/userId] access update failed:", error);
        throw new BoardError(502, "board.accessUpdateFailed");
    }
}

export async function PATCH(request: NextRequest, context: RouteContext<"/api/board/[id]/members/[userId]">) {
    try {
        const params = await context.params;
        const boardId = parseId(params.id);
        const user = await requireSessionUser();

        await requireBoardRole(boardId, user.$id, "owner");

        const limited = boardRateLimit(`board:membership:${user.$id}`, MEMBERSHIP_LIMIT, MEMBERSHIP_WINDOW_MS);

        if (limited) {
            return limited;
        }

        const body = await request.json().catch(() => null);
        const parsed = updateRoleSchema.safeParse(body);

        if (!parsed.success) {
            return NextResponse.json({ error: "board.invalid" }, { status: 400 });
        }

        const target = await getMembership(boardId, params.userId);

        if (!target) {
            throw new BoardError(404, "board.memberNotFound");
        }

        if (target.role === "owner") {
            throw new BoardError(400, "board.ownerRole");
        }

        const role = parsed.data.role;

        if (ROLE_RANK[role] > ROLE_RANK[target.role]) {
            await updateRole(boardId, target.userId, role);

            try {
                await syncAccess(boardId, target.userId, role);

            } catch (error) {
                await updateRole(boardId, target.userId, target.role).catch(() => undefined);
                throw error;
            }

        } else if (ROLE_RANK[role] < ROLE_RANK[target.role]) {
            await syncAccess(boardId, target.userId, role);
            await updateRole(boardId, target.userId, role);
        }

        if (role !== target.role) {
            after(() => notifyAccessChanged(boardId, target.userId));
        }

        const account = await createServerUsers().get({ userId: target.userId }).catch(() => null);

        const summary:MemberSummary = {
            userId: target.userId,
            name: account?.name ?? "",
            email: account?.email ?? "",
            role
        };

        return NextResponse.json(summary);
    } catch (error) {
        return boardErrorResponse(error);
    }
}

export async function DELETE(_request: NextRequest, context: RouteContext<"/api/board/[id]/members/[userId]">) {
    try {
        const params = await context.params;
        const boardId = parseId(params.id);
        const user = await requireSessionUser();

        if (params.userId === user.$id) {
            const membership = await requireBoardRole(boardId, user.$id, "viewer");

            if (membership.role === "owner") {
                throw new BoardError(400, "board.ownerLeave");
            }

        } else {
            await requireBoardRole(boardId, user.$id, "owner");

            const target = await getMembership(boardId, params.userId);

            if (!target) {
                throw new BoardError(404, "board.memberNotFound");
            }

        }

        const limited = boardRateLimit(`board:membership:${user.$id}`, MEMBERSHIP_LIMIT, MEMBERSHIP_WINDOW_MS);

        if (limited) {
            return limited;
        }

        await syncAccess(boardId, params.userId, null);
        await removeMember(boardId, params.userId);

        if (params.userId !== user.$id) {
            after(() => notifyAccessChanged(boardId, params.userId));
        }

        return new NextResponse(null, { status: 204 });
    } catch (error) {
        return boardErrorResponse(error);
    }
}