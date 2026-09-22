import { FloatingToolbar, Toolbar } from "@liveblocks/react-tiptap";
import { Editor, useEditorState } from "@tiptap/react";
import { ToolbarMedia } from "./ToolbarMedia";
import { ToolbarInlineAdvanced, ToolbarHighlightColor, ToolbarFontColor } from "./TextInlineAdvanced";
import { ToolbarAlignment } from "./ToolbarAlignment";
import { ToolbarBlockSelector } from "./ToolbarBlockSelector";
import { Avatars } from "./Avatars";
import { BoardAccessView } from "@/board/views/BoardAccessView";
import type { BoardRole } from "@/board/types";
import type { BoardDetails } from "@/board/hooks/useBoards";

type Props = {
  editor: Editor | null;
};

export function StaticToolbar({ editor }: Props) {
  useEditorState({
    editor,
    selector: (ctx) => ctx.editor?.state,
    equalityFn: Object.is,
  });

  return (
    <Toolbar editor={editor} data-toolbar="static">
      <Toolbar.SectionHistory />
      <Toolbar.Separator />
      <ToolbarBlockSelector editor={editor} />
      <Toolbar.Separator />
      <Toolbar.SectionInline />
      <ToolbarHighlightColor editor={editor} />
      <ToolbarFontColor editor={editor} />
      <ToolbarInlineAdvanced editor={editor} />
      <Toolbar.Separator />
      <ToolbarAlignment editor={editor} />
      <Toolbar.Separator />
      <ToolbarMedia editor={editor} />
      <Toolbar.Separator />
      <Toolbar.SectionCollaboration />
    </Toolbar>
  );
}

export function SelectionToolbar({ editor }: Props) {
  useEditorState({
    editor,
    selector: (ctx) => ctx.editor?.state,
    equalityFn: Object.is,
  });

  return (
    <FloatingToolbar editor={editor} data-toolbar="selection">
      <ToolbarBlockSelector editor={editor} />
      <Toolbar.Separator />
      <Toolbar.SectionInline />
      <ToolbarHighlightColor editor={editor} />
      <ToolbarFontColor editor={editor} />
      <Toolbar.Separator />
      <Toolbar.SectionCollaboration />
    </FloatingToolbar>
  );
}

type MetaProps = Props & BoardDetails & { boardId: string; role: BoardRole };

// right side of the header: who is online and board settings
export function BoardMetaToolbar({ editor, boardId, role, title, description }: MetaProps) {
  return (
    <Toolbar editor={editor} data-toolbar="meta" aria-label="Board">
      <Avatars />
      <BoardAccessView boardId={boardId} role={role} title={title} description={description} />
    </Toolbar>
  );
}
