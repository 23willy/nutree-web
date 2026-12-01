import {boardErrorResponse} from "@/features/board/utils/errors";
import {requireSessionUser} from "@/features/board/server/authorize.server";
import {AUTH_COOKIE, createSessionAccount} from "@/features/auth/appwrite.server";
import {cookies} from "next/headers";
import {NextResponse} from "next/server";
import {boardRateLimit} from "@/features/board/server/boardRateLimit.server";

const TOKEN_LIMIT = 30;
const TOKEN_WINDOW_MS = 60 * 1000;

export async function POST() {
    try {
        const user = await requireSessionUser();

        const limited = boardRateLimit(`board:collaboration:token:${user.$id}`, TOKEN_LIMIT, TOKEN_WINDOW_MS);

        if (limited) {
            return limited;
        }

        const secret = (await cookies()).get(AUTH_COOKIE)?.value ?? "";
        const { jwt } = await createSessionAccount(secret).createJWT();

        return NextResponse.json({ token: jwt, userId: user.$id });

    } catch (error) {
        return boardErrorResponse(error);
    }
}