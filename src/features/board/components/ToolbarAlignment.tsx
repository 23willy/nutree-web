// modified from the Liveblocks Tiptap example (Apache-2.0) - https://github.com/liveblocks/liveblocks
import { ToolbarButton } from "./ToolbarPopoverButton";
import { Editor, useEditorState } from "@tiptap/react";
import {
  AlignCenterIcon,
  AlignJustifyIcon,
  AlignLeftIcon,
  AlignRightIcon,
} from "@/features/board/icons";
import { useTranslation } from "@/features/settings/hooks/useTranslation";

type Props = {
  editor: Editor | null;
};

export function ToolbarAlignment({ editor }: Props) {
  const { t } = useTranslation("boards");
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
      <ToolbarButton
        name={t("editor.align.left")}
        icon={<AlignLeftIcon />}
        active={alignLeft}
        onClick={() => editor?.chain().focus().setTextAlign("left").run()}
        disabled={!editor?.can().chain().focus().setTextAlign("left").run()}
      />

      <ToolbarButton
        name={t("editor.align.center")}
        icon={<AlignCenterIcon />}
        active={alignCenter}
        onClick={() => editor?.chain().focus().setTextAlign("center").run()}
        disabled={!editor?.can().chain().focus().setTextAlign("center").run()}
      />

      <ToolbarButton
        name={t("editor.align.right")}
        icon={<AlignRightIcon />}
        active={alignRight}
        onClick={() => editor?.chain().focus().setTextAlign("right").run()}
        disabled={!editor?.can().chain().focus().setTextAlign("right").run()}
      />

      <ToolbarButton
        name={t("editor.align.justify")}
        icon={<AlignJustifyIcon />}
        active={alignJustify}
        onClick={() => editor?.chain().focus().setTextAlign("justify").run()}
        disabled={!editor?.can().chain().focus().setTextAlign("justify").run()}
      />
    </>
  );
}
