import {NextResponse} from "next/server";

export type BoardErrorStatus = 400 | 401 | 403 | 404 | 409 | 429 | 502;

export class BoardError extends Error {
    constructor(public readonly status: BoardErrorStatus, public readonly key: string) {
        super(key);
        this.name = "BoardError";
    }
}

export function boardErrorResponse(error: unknown): NextResponse {
    if (error instanceof BoardError) {
        return NextResponse.json({ error: error.key }, { status: error.status });
    }
    console.error("[api/board]:", error);
    return NextResponse.json({ error: "board.unknown" }, { status: 500 });
}