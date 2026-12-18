// modified from the Liveblocks Tiptap example (Apache-2.0) - https://github.com/liveblocks/liveblocks
import { FloatingToolbar, Toolbar, ToolbarSeparator } from "./ToolbarPopoverButton";
import { Editor, useEditorState } from "@tiptap/react";
import { ToolbarMedia } from "./ToolbarMedia";
import { ToolbarInlineAdvanced, ToolbarHighlightColor, ToolbarFontColor } from "./TextInlineAdvanced";
import { ToolbarAlignment } from "./ToolbarAlignment";
import { ToolbarBlockSelector } from "./ToolbarBlockSelector";
import { ToolbarHistory, ToolbarMarks } from "./ToolbarSections";
import {Avatars, ConnectionStatus} from "./Avatars";
import { BoardAccessView } from "@/features/board/views/BoardAccessView";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import type { BoardRole } from "@/features/board/types";
import type { BoardDetails } from "@/features/board/hooks/useBoards";

type Props = {
  editor: Editor | null;
};

// the board's top toolbar; dimmed makes it inert while the header strip is being edited, since its buttons act on the board text
export function StaticToolbar({ editor, dimmed = false }: Props & { dimmed?: boolean }) {
  useEditorState({
    editor,
    selector: (ctx) => ctx.editor?.state,
    equalityFn: Object.is,
  });

  return (
    <Toolbar data-toolbar="static" inert={dimmed}>
      <ToolbarHistory editor={editor} />
      <ToolbarSeparator />
      <ToolbarBlockSelector editor={editor} />
      <ToolbarSeparator />
      <ToolbarMarks editor={editor} />
      <ToolbarHighlightColor editor={editor} />
      <ToolbarFontColor editor={editor} />
      <ToolbarInlineAdvanced editor={editor} />
      <ToolbarSeparator />
      <ToolbarAlignment editor={editor} />
      <ToolbarSeparator />
      <ToolbarMedia editor={editor} />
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
      <ToolbarSeparator />
      <ToolbarMarks editor={editor} />
      <ToolbarHighlightColor editor={editor} />
      <ToolbarFontColor editor={editor} />
    </FloatingToolbar>
  );
}

// selection toolbar for the board header: marks and alignment only, since the header has no blocks, colours or comments
export function HeaderToolbar({ editor }: Props) {
  useEditorState({
    editor,
    selector: (ctx) => ctx.editor?.state,
    equalityFn: Object.is,
  });

  return (
    <FloatingToolbar editor={editor} data-toolbar="selection">
      <ToolbarMarks editor={editor} />
      <ToolbarSeparator />
      <ToolbarAlignment editor={editor} />
    </FloatingToolbar>
  );
}

type MetaProps = Props & BoardDetails & { boardId: string; role: BoardRole };

// right side of the header: who is online and board settings
export function BoardMetaToolbar({ boardId, role, title, description }: MetaProps) {
  const { t } = useTranslation("boards");

  return (
    <Toolbar data-toolbar="meta" aria-label={t("editor.toolbarLabel")}>
        <ConnectionStatus />
        <Avatars />
        <BoardAccessView boardId={boardId} role={role} title={title} description={description} />
    </Toolbar>
  );
}
