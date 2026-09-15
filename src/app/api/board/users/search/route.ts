import { NextRequest, NextResponse } from "next/server";

import { parseBoardId, requireBoardAccess, requireSessionUser } from "@/board/authorize.server";
import { listMemberSummaries } from "@/board/membership.server";
import { boardErrorResponse } from "@/board/errors";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const boardId = parseBoardId(searchParams.get("board") ?? "");
    const text = (searchParams.get("text") ?? "").toLowerCase();
    const user = await requireSessionUser();

    await requireBoardAccess(boardId, user.$id, "viewer");

    const members = await listMemberSummaries(boardId);

    return NextResponse.json(
        members.filter((member) => member.name.toLowerCase().startsWith(text)).map((member) => member.userId)
    );


  } catch (error) {
    return boardErrorResponse(error);
  }
}
