import "@/board/styles/tokens.css";
import { Providers } from "./Providers";
import { Room } from "@/board/components/Room";
import { TextEditor } from "@/board/components/TextEditor";

export default function Home() {
  return (
    <Providers>
      <main>
        <Room roomId="liveblocks:examples:nextjs-tiptap-advanced">
          <TextEditor />
        </Room>
      </main>
    </Providers>
  );
}