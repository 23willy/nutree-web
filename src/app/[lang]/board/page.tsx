import "@/board/styles/tokens.css";
import "@/board/styles/editor.css";
import { TextEditor } from "@/board/components/TextEditor";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session.server";
import { boardIdSchema } from "@/board/board.schemas";
import { requireBoardAccess } from "@/board/authorize.server";
import { BoardAccessGuard } from "@/board/components/BoardAccessGuard";
import { BoardUnavailableView } from "@/board/views/BoardUnavailableView";
import { listBoardsForUser } from "@/board/boards.server";
import { LiveBoard } from "@/board/collaboration.client";

type Props = {
  searchParams: Promise<{ document?: string }>;
};

// redirect before unnecessary calls and renders
export default async function Home({ searchParams }: Props) {
  const { document } = await searchParams;
  const parsed = boardIdSchema.safeParse(document);

  if (!parsed.success) {
    redirect("/boards");
  }

  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  const access = await requireBoardAccess(parsed.data, user.$id, "viewer").catch((error: unknown) => {
    if (error instanceof Error && error.message === "board.notFound") {
      return null;
    }
    throw error;
  });

  // rendered here instead of notFound(): next's not-found boundary only resets on a pathname change, so switching boards from it would get stuck
  if (!access) {
    const boards = await listBoardsForUser(user.$id);

    return (
      <main className="h-full">
        <BoardUnavailableView boardId={parsed.data} boards={boards} />
      </main>
    );
  }

  return (
      <main>
        <LiveBoard boardId={access.board.$id}>
          <BoardAccessGuard boardId={access.board.$id} role={access.role} />
          <TextEditor
              boardId={access.board.$id}
              role={access.role}
              title={access.board.title}
              description={access.board.description}
              wordCount={access.board.wordCount}
              characterCount={access.board.characterCount}
          />
        </LiveBoard>
      </main>
  )
}