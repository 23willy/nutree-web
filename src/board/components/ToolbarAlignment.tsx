import { Toolbar } from "@liveblocks/react-tiptap";
import { Editor, useEditorState } from "@tiptap/react";
import {
  AlignCenterIcon,
  AlignJustifyIcon,
  AlignLeftIcon,
  AlignRightIcon,
} from "@/board/icons";

type Props = {
  editor: Editor | null;
};

export function ToolbarAlignment({ editor }: Props) {
  const { alignLeft, alignCenter, alignRight, alignJustify } = useEditorState({
    editor,
    selector: (ctx) => ({
      alignLeft: ctx.editor?.isActive({ textAlign: "left" }) ?? false,
      alignCenter: ctx.editor?.isActive({ textAlign: "center" }) ?? false,
      alignRight: ctx.editor?.isActive({ textAlign: "right" }) ?? false,
      alignJustify: ctx.editor?.isActive({ textAlign: "justify" }) ?? false,
    }),
  }) ?? { alignLeft: false, alignCenter: false, alignRight: false, alignJustify: false };

  return (
    <>
      <Toolbar.Toggle
        name="Align left"
        icon={<AlignLeftIcon />}
        active={alignLeft}
        onClick={() => editor?.chain().focus().setTextAlign("left").run()}
        disabled={!editor?.can().chain().focus().setTextAlign("left").run()}
      />

      <Toolbar.Toggle
        name="Align center"
        icon={<AlignCenterIcon />}
        active={alignCenter}
        onClick={() => editor?.chain().focus().setTextAlign("center").run()}
        disabled={!editor?.can().chain().focus().setTextAlign("center").run()}
      />

      <Toolbar.Toggle
        name="Align right"
        icon={<AlignRightIcon />}
        active={alignRight}
        onClick={() => editor?.chain().focus().setTextAlign("right").run()}
        disabled={!editor?.can().chain().focus().setTextAlign("right").run()}
      />

      <Toolbar.Toggle
        name="Justify"
        icon={<AlignJustifyIcon />}
        active={alignJustify}
        onClick={() => editor?.chain().focus().setTextAlign("justify").run()}
        disabled={!editor?.can().chain().focus().setTextAlign("justify").run()}
      />
    </>
  );
}
