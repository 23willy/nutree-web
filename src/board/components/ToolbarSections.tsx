import { Toolbar } from "@liveblocks/react-tiptap";
import { Editor, useEditorState } from "@tiptap/react";
import { Bold, Italic, MessageSquare, Redo2, Strikethrough, Underline, Undo2 } from "lucide-react";
import { useTranslation } from "@/core/settings/hooks/useTranslation";

type Props = {
  editor: Editor | null;
};

const ICON = { className: "lb-icon", strokeWidth: 1.5 };

// undo and redo with translated tooltips, replacing liveblocks' SectionHistory whose labels are fixed english
export function ToolbarHistory({ editor }: Props) {
  const { t } = useTranslation("boards");
  const { canUndo, canRedo } = useEditorState({
    editor,
    selector: (ctx) => ({
      canUndo: ctx.editor?.can().chain().focus().undo().run() ?? false,
      canRedo: ctx.editor?.can().chain().focus().redo().run() ?? false,
    }),
  }) ?? { canUndo: false, canRedo: false };

  return (
    <>
      <Toolbar.Button
        name={t("editor.history.undo")}
        icon={<Undo2 {...ICON} />}
        shortcut="Mod-Z"
        onClick={() => editor?.chain().focus().undo().run()}
        disabled={!canUndo}
      />
      <Toolbar.Button
        name={t("editor.history.redo")}
        icon={<Redo2 {...ICON} />}
        shortcut="Mod-Shift-Z"
        onClick={() => editor?.chain().focus().redo().run()}
        disabled={!canRedo}
      />
    </>
  );
}

// bold, italic, underline and strikethrough toggles with translated tooltips, replacing liveblocks' SectionInline; each shows only if the editor has that mark
export function ToolbarMarks({ editor }: Props) {
  const { t } = useTranslation("boards");
  const marks = useEditorState({
    editor,
    selector: (ctx) => ({
      bold: ctx.editor?.isActive("bold") ?? false,
      italic: ctx.editor?.isActive("italic") ?? false,
      underline: ctx.editor?.isActive("underline") ?? false,
      strike: ctx.editor?.isActive("strike") ?? false,
    }),
  }) ?? { bold: false, italic: false, underline: false, strike: false };

  const commands = editor?.commands ?? {};

  return (
    <>
      {"toggleBold" in commands && (
        <Toolbar.Toggle
          name={t("editor.marks.bold")}
          icon={<Bold {...ICON} />}
          shortcut="Mod-B"
          active={marks.bold}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        />
      )}
      {"toggleItalic" in commands && (
        <Toolbar.Toggle
          name={t("editor.marks.italic")}
          icon={<Italic {...ICON} />}
          shortcut="Mod-I"
          active={marks.italic}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        />
      )}
      {"toggleUnderline" in commands && (
        <Toolbar.Toggle
          name={t("editor.marks.underline")}
          icon={<Underline {...ICON} />}
          shortcut="Mod-U"
          active={marks.underline}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        />
      )}
      {"toggleStrike" in commands && (
        <Toolbar.Toggle
          name={t("editor.marks.strikethrough")}
          icon={<Strikethrough {...ICON} />}
          shortcut="Mod-Shift-S"
          active={marks.strike}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
        />
      )}
    </>
  );
}

// comment button with translated label and tooltip, replacing liveblocks' SectionCollaboration; hidden when the editor has no comments extension
export function ToolbarComment({ editor }: Props) {
  const { t } = useTranslation("boards");

  if (!editor || !("addPendingComment" in editor.commands)) {
    return null;
  }

  return (
    <Toolbar.Button
      name={t("editor.comment.tooltip")}
      icon={<MessageSquare {...ICON} />}
      onClick={() => editor.chain().focus().addPendingComment().run()}
    >
      {t("editor.comment.button")}
    </Toolbar.Button>
  );
}
