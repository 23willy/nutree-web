import { FloatingToolbar, Toolbar } from "@liveblocks/react-tiptap";
import { Editor, useEditorState } from "@tiptap/react";
import { ToolbarMedia } from "./ToolbarMedia";
import { ToolbarInlineAdvanced, ToolbarHighlightColor, ToolbarFontColor } from "./TextInlineAdvanced";
import { ToolbarAlignment } from "./ToolbarAlignment";
import { ToolbarBlockSelector } from "./ToolbarBlockSelector";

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
