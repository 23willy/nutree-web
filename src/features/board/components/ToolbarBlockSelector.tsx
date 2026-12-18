// modified from the Liveblocks Tiptap example (Apache-2.0) - https://github.com/liveblocks/liveblocks
import { useRef } from "react";
import { Editor, useEditorState } from "@tiptap/react";
import { Heading1, Heading2, Heading3, List, ListOrdered, Quote, SquareCheck, Type } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import styles from "./Toolbar.module.css";

type Props = {
  editor: Editor | null;
};

const BLOCKS = [
  { key: "text", icon: Type, isActive: () => false, setActive: (editor: Editor) => editor.chain().focus().clearNodes().run() },
  { key: "heading1", icon: Heading1, isActive: (editor: Editor) => editor.isActive("heading", { level: 1 }), setActive: (editor: Editor) => editor.chain().focus().clearNodes().toggleHeading({ level: 1 }).run() },
  { key: "heading2", icon: Heading2, isActive: (editor: Editor) => editor.isActive("heading", { level: 2 }), setActive: (editor: Editor) => editor.chain().focus().clearNodes().toggleHeading({ level: 2 }).run() },
  { key: "heading3", icon: Heading3, isActive: (editor: Editor) => editor.isActive("heading", { level: 3 }), setActive: (editor: Editor) => editor.chain().focus().clearNodes().toggleHeading({ level: 3 }).run() },
  { key: "bulletList", icon: List, isActive: (editor: Editor) => editor.isActive("bulletList"), setActive: (editor: Editor) => editor.chain().focus().clearNodes().toggleBulletList().run() },
  { key: "orderedList", icon: ListOrdered, isActive: (editor: Editor) => editor.isActive("orderedList"), setActive: (editor: Editor) => editor.chain().focus().clearNodes().toggleOrderedList().run() },
  { key: "blockquote", icon: Quote, isActive: (editor: Editor) => editor.isActive("blockquote"), setActive: (editor: Editor) => editor.chain().focus().clearNodes().toggleBlockquote().run() },
  { key: "taskList", icon: SquareCheck, isActive: (editor: Editor) => editor.isActive("taskList"), setActive: (editor: Editor) => editor.chain().focus().toggleTaskList().run() },
];

// block type dropdown on the ff select: shows the block under the cursor (text when nothing else matches), picking one converts the block and passes the focus radix returns to the trigger on to the editor
export function ToolbarBlockSelector({ editor }: Props) {
  const { t } = useTranslation("boards");
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => (current && BLOCKS.find((block) => block.isActive(current))?.key) ?? "text",
  }) ?? "text";

  const pickedRef = useRef(false);

  return (
    <Select
      value={active}
      size="compact"
      onValueChange={(key) => {
        const block = BLOCKS.find((item) => item.key === key);
        if (editor && block) {
          pickedRef.current = true;
          block.setActive(editor);
        }
      }}
    >
      <SelectTrigger
        variant="borderless"
        className={styles.blockSelector}
        aria-label={t("editor.blocks.label")}
        onFocus={() => {
          if (pickedRef.current) {
            pickedRef.current = false;
            editor?.commands.focus();
          }
        }}
      />
      <SelectContent>
        {BLOCKS.map((block, index) => (
          <SelectItem key={block.key} index={index} value={block.key} icon={block.icon}>
            {t(`editor.blocks.${block.key}`)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
