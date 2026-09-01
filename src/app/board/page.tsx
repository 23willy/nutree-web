import "@/board/styles/tokens.css";
import { Providers } from "./Providers";
import { Room } from "@/board/components/Room";
import { TextEditor } from "@/board/components/TextEditor";
import {buildRoomId, isValidRoomSegment} from "@/board/roomId";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/core/auth/session.server";

type Props = {
  searchParams: Promise<{ room?: string }>;
};

// redirect before unnecessary calls and renders
export default async function Home({ searchParams }: Props) {
  const { room } = await searchParams;

  if (!room || !isValidRoomSegment(room)) {
    redirect("/boards");
  }
  const user = await getSessionUser();

  if (!user) {
    redirect("/login");
  }

  const roomId = buildRoomId( { ownerId: user.$id, boardId: room });

  return (
    <Providers>
      <main>
        <Room roomId={roomId}>
          <TextEditor slug={room} />
        </Room>
      </main>
    </Providers>
  );
}