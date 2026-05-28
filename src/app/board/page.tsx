import "@/board/styles/tokens.css";
import { Providers } from "./Providers";
import { Room } from "@/board/components/Room";
import { TextEditor } from "@/board/components/TextEditor";

type Props = {
  searchParams: Promise<{ room?: string }>;
};

export default async function Home({ searchParams }: Props) {
  const { room } = await searchParams;
  const roomId = room
    ? `nutree:board:${room}`
    : "liveblocks:examples:nextjs-tiptap-advanced";

  return (
    <Providers>
      <main>
        <Room roomId={roomId}>
          <TextEditor slug={room ?? "default"} />
        </Room>
      </main>
    </Providers>
  );
}