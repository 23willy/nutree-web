"use client";

import { useEffect } from "react";

import { useThreads, useStorage, useMutation, useOthers, useSelf } from "@liveblocks/react/suspense";
import {
  FloatingComposer,
  FloatingThreads, useIsEditorReady,
  useLiveblocksExtension,
} from "@liveblocks/react-tiptap";

import { buildIngredientNodes } from "@/board/tiptap/buildIngredientNodes";
import { DocumentSpinner } from "@/board/primitives/Spinner";
import { EyeIcon } from "@/board/icons";
import { useTranslation } from "@/core/settings/hooks/useTranslation";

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
import {EditorContent, useEditor} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

import { EditorView } from "@tiptap/pm/view";

import { CustomTaskItem } from "./CustomTaskItem";
import { ListItemLiftOnBackspace } from "./ListItemLiftOnBackspace";
import { StaticToolbar, SelectionToolbar, BoardMetaToolbar } from "./Toolbars";

import styles from "./TextEditor.module.css";
import "@liveblocks/react-ui/styles.css";
import "@liveblocks/react-ui/styles/dark/attributes.css";
import "@liveblocks/react-tiptap/styles.css";

import type { EditorEvents } from "@tiptap/core";

import type { BoardRole } from "@/board/types";
import type { ParsedRecipe } from "@/core/recipes/types/recipeExport";
import {saveBoardStats} from "@/board/hooks/useBoards";

const STATS_DEBOUNCE_MS = 5000;

// highlight that hands its colour to css as --highlight instead of an inline background, so dark mode can tint it under light text (globals.css .tiptap-highlight); the stored colour attribute is unchanged
const HighlightVar = Highlight.extend({
  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-color") || element.style.backgroundColor || null,
        renderHTML: (attributes) => attributes.color ? { "data-color": attributes.color, style: `--highlight: ${attributes.color}` } : {},
      },
    };
  },
});

type Props = { boardId: string, role: BoardRole, title: string, description: string, wordCount: number, characterCount: number }

export function TextEditor({ boardId, role, title, description, wordCount, characterCount }: Props) {
  return (
    <Editor key={role} boardId={boardId} role={role} title={title} description={description} wordCount={wordCount} characterCount={characterCount}/>
  );
}

// Collaborative text editor with simple rich text and live cursors, read-only for viewers
export function Editor({ boardId, role, title, description, wordCount, characterCount }: Props) {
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
      HighlightVar.configure({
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
        const payload = JSON.parse(pendingImport as string) as ParsedRecipe;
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

  // debounced save of word and character counts
  useEffect(() => {
    if (!editor || !editable) {
      return;
    }

    let saved = { wordCount, characterCount };
    let timer: ReturnType<typeof setTimeout> | null = null;

    const flush = () => {
      timer = null;
      const next = {
        wordCount: editor.storage.characterCount.words(),
        characterCount: editor.storage.characterCount.characters()
      }

      if (next.wordCount === saved.wordCount && next.characterCount === saved.characterCount) {
        return;
      }

      saveBoardStats(boardId, next)
          .then(() => { saved = next })
          .catch((error) => console.warn("[TextEditor] Failed to save board stats:", error));
    };

    const onUpdate = ({ transaction }: EditorEvents["update"]) => {
      const sync = transaction.getMeta("y-sync$");

      if (sync && !sync.isUndoRedoOperation) {
        return;
      }

      if (timer) {
        clearTimeout(timer);
      }

      timer = setTimeout(flush, STATS_DEBOUNCE_MS);
    };

    const flushPending = () => {
      if (timer) {
        clearTimeout(timer);
        flush();
      }
    };

    editor.on("update", onUpdate);
    window.addEventListener("pagehide", flushPending);

    return () => {
      editor.off("update", onUpdate);
      window.removeEventListener("pagehide", flushPending);
      flushPending();
    }

  }, [editor, editable, boardId, wordCount, characterCount]);

  const { threads } = useThreads();

  return (
    <div className={`${styles.container} tiptap-root`}>
      <div className={styles.editorHeader}>
        {editable ? <StaticToolbar editor={editor} /> : <ReadOnlyBadge />}
        <BoardMetaToolbar editor={editor} boardId={boardId} role={role} title={title} description={description} />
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

function ReadOnlyBadge() {
  const { t } = useTranslation("boards");

  return (
    <span className={styles.readOnly}>
      <EyeIcon style={{ width: "16px" }} />
      {t("header.readOnly")}
    </span>
  );
}

// Prevents a matchesNode error on hot reloading
if (process.env.NODE_ENV === "development") {
  EditorView.prototype.updateState = function updateState(state) {
    // @ts-expect-error docView is private
    if (!this.docView) return;
    // @ts-expect-error updateStateInner is private
    this.updateStateInner(state, this.state.plugins != state.plugins);
  }
}