import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";

import { serverEnv } from "@/features/auth/env.server";
import { notifyAccessChanged, setAccess } from "@/features/board/collaboration.server";
import { deleteBoard, listBoardsForUser } from "@/features/board/server/boards.server";
import { deleteInvitesOf } from "@/features/board/server/invites.server";
import { removeMember } from "@/features/board/server/membership.server";

function isAppwrite(request: NextRequest): boolean {
    const expected = Buffer.from("Basic " + Buffer.from("appwrite:" + serverEnv.APPWRITE_WEBHOOK_SECRET).toString("base64"));
    const received = Buffer.from(request.headers.get("authorization") ?? "");

    return expected.length === received.length && timingSafeEqual(expected, received);
}

export async function POST(request: NextRequest) {
    if (!isAppwrite(request)) {
        return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }

    const user = await request.json();

    for (const board of await listBoardsForUser(user.$id)) {
        if (board.role === "owner") {
            await deleteBoard(board.id);
        } else {
            await setAccess(board.id, user.$id, null);
            await removeMember(board.id, user.$id);
            await notifyAccessChanged(board.id, user.$id);
        }
    }

    await deleteInvitesOf(user.email.toLowerCase(), user.$id);

    return new NextResponse(null, { status: 204 });
}
