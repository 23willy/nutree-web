import { Toolbar } from "@liveblocks/react-tiptap";
import { Editor, useEditorState } from "@tiptap/react";
import { useState } from "react";
import { CrossIcon, HighlightIcon, LinkIcon } from "@/board/icons";
import { Button } from "@/board/primitives/Button";
import { Input } from "@/board/primitives/Input";
import { Popover } from "@/board/primitives/Popover";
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

const FONT_COLORS = [{ label: "Black", value: "#000000" },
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
    if (color === "#000000") {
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
              data-active={!activeColor ? value === "#000000" : activeColor === value}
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
  function toggleLink(link: string) {
    editor?.chain().focus().toggleLink({ href: link }).run();
  }

  return (
    <Popover
      content={
        <LinkPopover
          onSubmit={toggleLink}
          onRemoveLink={toggleLink}
          showRemove={editor?.getAttributes("link").href}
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
  onSubmit: (url: string) => void;
  onRemoveLink: (url: string) => void;
  showRemove: boolean;
};

function LinkPopover({ onSubmit, onRemoveLink, showRemove }: LinkPopoverProps) {
  const [value, setValue] = useState("");

  return (
    <form
      className={styles.toolbarPopover}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(value);
      }}
    >
      <label className={styles.toolbarPopoverLabel} htmlFor="">
        Add link to selected text
      </label>
      <div className={styles.toolbarPopoverBar}>
        <Input
          className={styles.toolbarPopoverInput}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        {showRemove ? (
          <Button
            variant="secondary"
            onClick={(e) => {
              e.stopPropagation();
              onRemoveLink(value);
            }}
            aria-label="Remove link"
          >
            <CrossIcon />
          </Button>
        ) : null}
        <Button className={styles.toolbarPopoverButton}>Add link</Button>
      </div>
    </form>
  );
}
