"use client";

import { useEffect } from "react";

import { ClientSideSuspense, useThreads, useStorage, useMutation, useOthers, useSelf } from "@liveblocks/react/suspense";
import {
  FloatingComposer,
  FloatingThreads, useIsEditorReady,
  useLiveblocksExtension,
} from "@liveblocks/react-tiptap";

import { buildIngredientNodes } from "@/board/tiptap/buildIngredientNodes";
import { DocumentSpinner } from "@/board/primitives/Spinner";
import { ShareDialog } from "@/board/components/ShareDialog";

import { Color } from "@tiptap/extension-color";
import Highlight from "@tiptap/extension-highlight";
import { Image } from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import { TextStyle } from "@tiptap/extension-text-style";
import { Underline } from "@tiptap/extension-underline";
import { TaskList } from "@tiptap/extension-list";
import { TextAlign } from "@tiptap/extension-text-align";
import { Typography } from "@tiptap/extension-typography";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

import { EditorView } from "prosemirror-view";

import { CustomTaskItem } from "./CustomTaskItem";
import { ListItemLiftOnBackspace } from "./ListItemLiftOnBackspace";
import { StaticToolbar, SelectionToolbar } from "./Toolbars";

import styles from "./TextEditor.module.css";
import "@liveblocks/react-ui/styles.css";
import "@liveblocks/react-ui/styles/dark/attributes.css";
import "@liveblocks/react-tiptap/styles.css";

import type { BoardRole } from "@/board/types";
import type { ParsedRecipe } from "@/core/recipes/types/recipeExport";


type Props = { boardId: string, role: BoardRole }

export function TextEditor({ boardId, role }: Props) {
  return (
    <ClientSideSuspense fallback={<DocumentSpinner />}>
      <Editor key={role} boardId={boardId} role={role} />
    </ClientSideSuspense>
  );
}

// Collaborative text editor with simple rich text and live cursors, read-only for viewers
export function Editor({ boardId, role }: Props) {
  const editable = role !== "viewer";
  const liveblocks = useLiveblocksExtension();

  const pendingImport = useStorage((root) => root.pendingImport);
  const isReady = useIsEditorReady();

  const selfWriterId = useSelf((me) => (me.canWrite ? me.connectionId : null));
  const lowestOtherWriterId = useOthers((others) =>
      others.reduce((min, other) => (other.canWrite ? Math.min(min, other.connectionId) : min), Infinity));

  const isImportLeader = selfWriterId !== null && selfWriterId < lowestOtherWriterId;

  const clearPendingImport = useMutation(({ storage }) => {
    storage.set("pendingImport", null);
  }, []);

  const editor = useEditor({
    immediatelyRender: false,
    editable,
    editorProps: {
      attributes: {
        // Add styles to editor element
        class: styles.editor,
      },
    },
    extensions: [
      liveblocks,
      StarterKit.configure({
        blockquote: {
          HTMLAttributes: {
            class: "tiptap-blockquote",
          },
        },
        codeBlock: false,
        code: false,
        link: false,
        underline: false,
        heading: {
          levels: [1, 2, 3],
          HTMLAttributes: {
            class: "tiptap-heading",
          },
        },
        // The Collaboration extension comes with its own history handling
        undoRedo: false,
        horizontalRule: {
          HTMLAttributes: {
            class: "tiptap-hr",
          },
        },
        listItem: {
          HTMLAttributes: {
            class: "tiptap-list-item",
          },
        },
        orderedList: {
          HTMLAttributes: {
            class: "tiptap-ordered-list",
          },
        },
        paragraph: {
          HTMLAttributes: {
            class: "tiptap-paragraph",
          },
        },
      }),
      Highlight.configure({
        multicolor: true,
        HTMLAttributes: {
          class: "tiptap-highlight",
        },
      }),
      Image.configure({
        HTMLAttributes: {
          class: "tiptap-image",
        },
      }),
      Link.configure({
        HTMLAttributes: {
          class: "tiptap-link",
        },
      }),
      Placeholder.configure({
        placeholder: editable ? "Start writing..." : "",
        emptyEditorClass: "tiptap-empty",
      }),
      CustomTaskItem,
      ListItemLiftOnBackspace,
      TaskList.configure({
        HTMLAttributes: {
          class: "tiptap-task-list",
        },
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Typography,
      TextStyle,
      Color,
      Underline,
      CharacterCount,
    ],
    onUpdate({ editor: e }) {
      if (!boardId) return
      const words = e.storage.characterCount.words()
      const chars = e.storage.characterCount.characters()
      localStorage.setItem(`nutree:board-stats:${boardId}`, JSON.stringify({ words, chars }))
    },
  });

  useEffect(() => {
    if (!editable || !isImportLeader || !pendingImport || !editor || editor.isDestroyed || !isReady) {
      return;
    }

    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled || editor.isDestroyed) {
        return;
      }

      try {
        const payload = JSON.parse(pendingImport as string) as ParsedRecipe & { timestamp: number };
        const nodes = buildIngredientNodes(payload);

        editor.chain().focus().insertContentAt(editor.state.doc.content.size, nodes).run();
      } catch {
        // malformed Liveblocks payload — discard silently
      } finally {
        clearPendingImport();
      }
    });

    return () => {
      cancelled = true;
    }

  }, [editable, isImportLeader, pendingImport, editor, clearPendingImport, isReady]);

  const { threads } = useThreads();

  return (
    <div className={`${styles.container} tiptap-root`}>
      <div className={styles.editorHeader}>
        {editable && <StaticToolbar editor={editor} />}
        <ShareDialog boardId={boardId} role={role} />
      </div>
      <div className={styles.editorPanel}>
        {!isReady && <DocumentSpinner />}
        <div className={styles.editorBody} hidden={!isReady}>
          {editable && <SelectionToolbar editor={editor} />}
          <EditorContent editor={editor} className={styles.editorContainer} />
          {editable && <FloatingComposer editor={editor} style={{ width: "min(350px, calc(100vw - 32px))" }}/>}
          <FloatingThreads threads={threads} editor={editor} />
        </div>
      </div>
    </div>
  );
}

// Prevents a matchesNode error on hot reloading
EditorView.prototype.updateState = function updateState(state) {
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-expect-error
  if (!this.docView) return;
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-expect-error
  this.updateStateInner(state, this.state.plugins != state.plugins);
};
