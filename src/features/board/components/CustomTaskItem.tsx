// modified from the Liveblocks Tiptap example (Apache-2.0) - https://github.com/liveblocks/liveblocks
import { TaskItem } from "@tiptap/extension-list";
import {
  NodeViewContent,
  NodeViewProps,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import gsap from "gsap";
import { Checkbox } from "@/features/board/primitives/Checkbox";
import styles from "./CustomTaskItem.module.css";

export const CustomTaskItem = TaskItem.extend({
  addNodeView: () => {
    return ReactNodeViewRenderer(TiptapCheckbox);
  },
});

function moveCheckedToBottom(editor: NodeViewProps["editor"], getPos: NodeViewProps["getPos"]) {
  if (!editor || typeof getPos !== "function") return;
  const pos = getPos();
  if (pos === undefined) return;

  const { state, dispatch } = editor.view;
  const $pos = state.doc.resolve(pos);
  const parent = $pos.parent;
  const parentStart = $pos.start();

  let thisIndex = -1;
  parent.forEach((_child, offset, index) => {
    if (parentStart + offset === pos) thisIndex = index;
  });

  if (thisIndex === -1 || thisIndex === parent.childCount - 1) return;

  const node = parent.child(thisIndex);
  const tr = state.tr
    .delete(pos, pos + node.nodeSize)
    .insert(parentStart + parent.content.size - node.nodeSize, node);
  dispatch(tr);
}

function TiptapCheckbox({ node, updateAttributes, editor, getPos }: NodeViewProps) {
  const handleChange = (checked: boolean) => {
    updateAttributes({ checked });
    if (!checked) return;

    const pos = typeof getPos === "function" ? getPos() : undefined;
    if (!editor || pos === undefined) { moveCheckedToBottom(editor, getPos); return; }

    const el = editor.view.nodeDOM(pos) as HTMLElement | null;
    const listEl = el?.parentElement;

    if (el && listEl) {
      gsap.to(el, {
        opacity: 0,
        duration: 0.3,
        ease: "power2.in",
        onComplete: () => {
          moveCheckedToBottom(editor, getPos);
          // find the new element at the bottom after ProseMirror has repainted
          requestAnimationFrame(() => requestAnimationFrame(() => {
            const newEl = listEl.lastElementChild as HTMLElement | null;
            if (newEl) gsap.fromTo(newEl, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: "power2.out" });
          }));
        },
      });
    } else {
      moveCheckedToBottom(editor, getPos);
    }
  };

  return (
    <NodeViewWrapper className={styles.tiptapTaskItem} data-checked={node.attrs.checked}>
      <label className={styles.tiptipTaskItemCheckbox} contentEditable={false}>
        <Checkbox
          checked={node.attrs.checked}
          onValueChange={handleChange}
          disabled={!editor?.isEditable}
        />
      </label>
      <NodeViewContent className={styles.tiptipTaskItemContent} />
    </NodeViewWrapper>
  );
}