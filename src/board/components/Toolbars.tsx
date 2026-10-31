import { FloatingToolbar, Toolbar } from "@liveblocks/react-tiptap";
import { Editor, useEditorState } from "@tiptap/react";
import { ToolbarMedia } from "./ToolbarMedia";
import { ToolbarInlineAdvanced, ToolbarHighlightColor, ToolbarFontColor } from "./TextInlineAdvanced";
import { ToolbarAlignment } from "./ToolbarAlignment";
import { ToolbarBlockSelector } from "./ToolbarBlockSelector";
import { ToolbarComment, ToolbarHistory, ToolbarMarks } from "./ToolbarSections";
import { Avatars } from "./Avatars";
import { BoardAccessView } from "@/board/views/BoardAccessView";
import { useTranslation } from "@/core/settings/hooks/useTranslation";
import type { BoardRole } from "@/board/types";
import type { BoardDetails } from "@/board/hooks/useBoards";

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
    <Toolbar editor={editor} data-toolbar="static" inert={dimmed}>
      <ToolbarHistory editor={editor} />
      <Toolbar.Separator />
      <ToolbarBlockSelector editor={editor} />
      <Toolbar.Separator />
      <ToolbarMarks editor={editor} />
      <ToolbarHighlightColor editor={editor} />
      <ToolbarFontColor editor={editor} />
      <ToolbarInlineAdvanced editor={editor} />
      <Toolbar.Separator />
      <ToolbarAlignment editor={editor} />
      <Toolbar.Separator />
      <ToolbarMedia editor={editor} />
      <Toolbar.Separator />
      <ToolbarComment editor={editor} />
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
      <ToolbarMarks editor={editor} />
      <ToolbarHighlightColor editor={editor} />
      <ToolbarFontColor editor={editor} />
      <Toolbar.Separator />
      <ToolbarComment editor={editor} />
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
      <Toolbar.Separator />
      <ToolbarAlignment editor={editor} />
    </FloatingToolbar>
  );
}

type MetaProps = Props & BoardDetails & { boardId: string; role: BoardRole };

// right side of the header: who is online and board settings
export function BoardMetaToolbar({ editor, boardId, role, title, description }: MetaProps) {
  const { t } = useTranslation("boards");

  return (
    <Toolbar editor={editor} data-toolbar="meta" aria-label={t("editor.toolbarLabel")}>
      <Avatars />
      <BoardAccessView boardId={boardId} role={role} title={title} description={description} />
    </Toolbar>
  );
}
