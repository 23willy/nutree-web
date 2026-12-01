import { ToolbarButton } from "./ToolbarPopoverButton";
import { Editor, useEditorState } from "@tiptap/react";
import { Bold, Italic, Redo2, Strikethrough, Underline, Undo2 } from "lucide-react";
import { useTranslation } from "@/features/settings/hooks/useTranslation";

type Props = {
  editor: Editor | null;
};

const ICON = { strokeWidth: 1.5 };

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
      <ToolbarButton
        name={t("editor.history.undo")}
        icon={<Undo2 {...ICON} />}
        shortcut="Mod-Z"
        onClick={() => editor?.chain().focus().undo().run()}
        disabled={!canUndo}
      />
      <ToolbarButton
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
        <ToolbarButton
          name={t("editor.marks.bold")}
          icon={<Bold {...ICON} />}
          shortcut="Mod-B"
          active={marks.bold}
          onClick={() => editor?.chain().focus().toggleBold().run()}
        />
      )}
      {"toggleItalic" in commands && (
        <ToolbarButton
          name={t("editor.marks.italic")}
          icon={<Italic {...ICON} />}
          shortcut="Mod-I"
          active={marks.italic}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
        />
      )}
      {"toggleUnderline" in commands && (
        <ToolbarButton
          name={t("editor.marks.underline")}
          icon={<Underline {...ICON} />}
          shortcut="Mod-U"
          active={marks.underline}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
        />
      )}
      {"toggleStrike" in commands && (
        <ToolbarButton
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
