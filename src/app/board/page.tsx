import "@/board/styles/tokens.css";
import { Providers } from "./Providers";
import { Room } from "@/board/components/Room";
import { TextEditor } from "@/board/components/TextEditor";
import { buildRoomId } from "@/board/roomId";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session.server";
import { boardIdSchema } from "@/board/board.schemas";
import { requireBoardAccess } from "@/board/authorize.server";
import { BoardAccessGuard } from "@/board/components/BoardAccessGuard";

type Props = {
  searchParams: Promise<{ room?: string }>;
};

// redirect before unnecessary calls and renders
export default async function Home({ searchParams }: Props) {
  const { room } = await searchParams;
  const parsed = boardIdSchema.safeParse(room);

  if (!parsed.success) {
    redirect("/boards");
  }

  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  const access = await requireBoardAccess(parsed.data, user.$id, "viewer").catch((error: unknown) => {
    if (error instanceof Error) {
      if (error.message === "board.notFound") {
        notFound();
      }
    }
    throw error;
  });

  const roomId = buildRoomId(access.board.$id);

  return (
    <Providers boardId={access.board.$id}>
      <main>
        <Room roomId={roomId}>
          <BoardAccessGuard boardId={access.board.$id} role={access.role} />
          <TextEditor
              boardId={access.board.$id}
              role={access.role}
              title={access.board.title}
              description={access.board.description}
              wordCount={access.board.wordCount}
              characterCount={access.board.characterCount}
          />
        </Room>
      </main>
    </Providers>
  )
}