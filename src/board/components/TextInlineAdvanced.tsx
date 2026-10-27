import { Toolbar } from "@liveblocks/react-tiptap";
import { Editor, useEditorState } from "@tiptap/react";
import { useId, useState } from "react";
import { CrossIcon, HighlightIcon, LinkIcon } from "@/board/icons";
import { normalizeUrl } from "@/board/normalizeUrl";
import { Input } from "@/board/primitives/Input";
import { Popover } from "@/board/primitives/Popover";
import { ToolbarPopoverButton } from "./ToolbarPopoverButton";
import styles from "./Toolbar.module.css";

type Props = {
  editor: Editor | null;
};

const HIGHLIGHT_COLORS = [
  { label: "Yellow", value: "#fef08a" },
  { label: "Green", value: "#86efac" },
  { label: "Blue", value: "#93c5fd" },
  { label: "Pink", value: "#f9a8d4" },
  { label: "Purple", value: "#c4b5fd" },
  { label: "Orange", value: "#fdba74" },
  { label: "Red", value: "#fca5a5" },
  { label: "Teal", value: "#5eead4" },
];

export function ToolbarHighlightColor({ editor }: Props) {
  const [open, setOpen] = useState(false);
  const { activeColor, isHighlightActive } = useEditorState({
    editor,
    selector: (ctx) => ({
      activeColor: ctx.editor?.getAttributes("highlight").color as string | undefined,
      isHighlightActive: ctx.editor?.isActive("highlight") ?? false,
    }),
  }) ?? { activeColor: undefined, isHighlightActive: false };

  function applyColor(color: string) {
    editor?.chain().focus().toggleHighlight({ color }).run();
    setOpen(false);
  }

  function removeHighlight() {
    editor?.chain().focus().unsetHighlight().run();
    setOpen(false);
  }

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      content={
        <div className={styles.highlightSwatches}>
          {HIGHLIGHT_COLORS.map(({ label, value }) => (
            <button
              key={value}
              title={label}
              aria-label={label}
              className={styles.highlightSwatch}
              style={{ background: value }}
              data-active={activeColor === value}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyColor(value)}
            />
          ))}
          <button
            title="Remove highlight"
            aria-label="Remove highlight"
            className={`${styles.highlightSwatch} ${styles.highlightSwatchRemove}`}
            data-active={!activeColor}
            onMouseDown={(e) => e.preventDefault()}
            onClick={removeHighlight}
          >
            <CrossIcon style={{ width: 10, height: 10 }} />
          </button>
        </div>
      }
    >
      <Toolbar.Toggle
        name="Highlight"
        icon={<HighlightIcon style={{ width: "17.5px" }} />}
        active={isHighlightActive}
      />
    </Popover>
  );
}

// the default swatch is the text's own colour (dark in light mode, light in dark mode); picking it removes the colour mark
const DEFAULT_COLOR = "currentColor";

const FONT_COLORS = [{ label: "Default", value: DEFAULT_COLOR },
  { label: "Red", value: "#ef4444" },
  { label: "Orange", value: "#f97316" },
  { label: "Yellow", value: "#eab308" },
  { label: "Green", value: "#22c55e" },
  { label: "Blue", value: "#3b82f6" },
  { label: "Purple", value: "#a855f7" },
  { label: "Pink", value: "#ec4899" },
];

export function ToolbarFontColor({ editor }: Props) {
  const [open, setOpen] = useState(false);
  const { activeColor } = useEditorState({
    editor,
    selector: (ctx) => ({
      activeColor: ctx.editor?.getAttributes("textStyle").color as string | undefined,
    }),
  }) ?? { activeColor: undefined };

  function applyColor(color: string) {
    if (color === DEFAULT_COLOR) {
      editor?.chain().focus().unsetColor().run();
    } else {
      editor?.chain().focus().setColor(color).run();
    }
    setOpen(false);
  }

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      content={
        <div className={styles.highlightSwatches}>
          {FONT_COLORS.map(({ label, value }) => (
            <button
              key={value}
              title={label}
              aria-label={label}
              className={styles.highlightSwatch}
              style={{ background: value }}
              data-active={!activeColor ? value === DEFAULT_COLOR : activeColor === value}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyColor(value)}
            />
          ))}
        </div>
      }
    >
      <Toolbar.Toggle
        name="Font color"
        icon={
          <span
            style={{
              display: "inline-flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 2,
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 700, lineHeight: 1 }}>A</span>
            <span
              style={{
                width: 14,
                height: 3,
                borderRadius: 2,
                background: activeColor || "currentColor",
              }}
            />
          </span>
        }
        active={!!activeColor}
      />
    </Popover>
  );
}

export function ToolbarInlineAdvanced({ editor }: Props) {
  // sets or replaces the link on the selection, returns false for empty or unsafe urls
  function setLink(input: string) {
    const href = normalizeUrl(input);

    if (!href) {
      return false;
    }

    editor?.chain().focus().extendMarkRange("link").setLink({ href }).run();
    return true;
  }

  // removes the whole link the cursor is in, not just the selected part
  function removeLink() {
    editor?.chain().focus().extendMarkRange("link").unsetLink().run();
  }

  return (
    <Popover
      content={
        <LinkPopover
          onSubmit={setLink}
          onRemoveLink={removeLink}
          showRemove={Boolean(editor?.getAttributes("link").href)}
        />
      }
    >
      <Toolbar.Toggle
        name="Link"
        icon={<LinkIcon style={{ width: "17px" }} />}
        active={editor?.isActive("link") ?? false}
        disabled={!editor?.can().chain().focus().setLink({ href: "" }).run()}
      />
    </Popover>
  );
}

type LinkPopoverProps = {
  onSubmit: (url: string) => boolean;
  onRemoveLink: () => void;
  showRemove: boolean;
};

function LinkPopover({ onSubmit, onRemoveLink, showRemove }: LinkPopoverProps) {
  const [value, setValue] = useState("");
  const [invalid, setInvalid] = useState(false);
  const inputId = useId();

  return (
    <form
      className={styles.toolbarPopover}
      onSubmit={(e) => {
        e.preventDefault();
        setInvalid(!onSubmit(value));
      }}
    >
      <label className={styles.toolbarPopoverLabel} htmlFor={inputId}>
        Add link to selected text
      </label>
      <div className={`lb-root ${styles.toolbarPopoverBar}`}>
        <Input
          id={inputId}
          aria-invalid={invalid || undefined}
          className={styles.toolbarPopoverInput}
          value={value}
          onChange={(e) => { setValue(e.target.value); setInvalid(false); }}
        />
        {showRemove ? (
          <ToolbarPopoverButton
            onClick={(e) => {
              e.stopPropagation();
              onRemoveLink();
            }}
            aria-label="Remove link"
          >
            Remove
          </ToolbarPopoverButton>
        ) : null}
        <ToolbarPopoverButton type="submit" primary>
          Add
        </ToolbarPopoverButton>
      </div>
    </form>
  );
}
