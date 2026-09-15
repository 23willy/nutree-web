import { NextRequest, NextResponse } from "next/server";

import { parseBoardId, requireBoardAccess, requireSessionUser } from "@/board/authorize.server";
import { listMemberSummaries } from "@/board/membership.server";
import { boardErrorResponse } from "@/board/errors";
import { userColorFromId } from "@/board/userColor";

export async function GET(request: NextRequest) {

  try {
    const {searchParams} = request.nextUrl;
    const boardId = parseBoardId(searchParams.get("board") ?? "");
    const user = await requireSessionUser();

    await requireBoardAccess(boardId, user.$id, "viewer");

    const members = new Map((await listMemberSummaries(boardId)).map((member) => [member.userId, member]));

    return NextResponse.json(searchParams.getAll("userIds").map((userId) => {
      const member = members.get(userId);

      return member ? {
        name: member.name,
        color: userColorFromId(member.userId),
      } : null;
    }));

  } catch (error) {
    return boardErrorResponse(error);
  }

}
