// modified from the Liveblocks Tiptap example (Apache-2.0) - https://github.com/liveblocks/liveblocks
import { Editor, useEditorState } from "@tiptap/react";
import { useId, useState } from "react";
import { CrossIcon, HighlightIcon, LinkIcon } from "@/features/board/icons";
import { normalizeUrl } from "@/features/board/utils/normalizeUrl";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { Input } from "@/features/board/primitives/Input";
import { Popover } from "@/features/board/primitives/Popover";
import { ToolbarButton, ToolbarPopoverButton } from "./ToolbarPopoverButton";
import styles from "./Toolbar.module.css";

type Props = {
  editor: Editor | null;
};

const HIGHLIGHT_COLORS = [
  { key: "yellow", value: "#fef08a" },
  { key: "green", value: "#86efac" },
  { key: "blue", value: "#93c5fd" },
  { key: "pink", value: "#f9a8d4" },
  { key: "purple", value: "#c4b5fd" },
  { key: "orange", value: "#fdba74" },
  { key: "red", value: "#fca5a5" },
  { key: "teal", value: "#5eead4" },
];

export function ToolbarHighlightColor({ editor }: Props) {
  const { t } = useTranslation("boards");
  const [open, setOpen] = useState(false);
  const { activeColor, isHighlightActive } = useEditorState({
    editor,
    selector: (ctx) => ({
      activeColor: ctx.editor?.getAttributes("highlight").color as string | undefined,
      isHighlightActive: ctx.editor?.isActive("highlight") ?? false,
    }),
  }) ?? { activeColor: undefined, isHighlightActive: false };

  // toggles, so picking the active colour again removes the highlight
  function applyColor(color: string) {
    editor?.chain().focus().toggleHighlight({ color }).run();
    setOpen(false);
  }

  return (
    <Popover
      open={open}
      onOpenChange={setOpen}
      content={
        <div className={styles.highlightSwatches}>
          {HIGHLIGHT_COLORS.map(({ key, value }) => {
            const isActive = activeColor === value;
            const label = isActive ? t("editor.removeHighlight") : t(`editor.colors.${key}`);

            return (
              <button
                key={value}
                title={label}
                aria-label={label}
                className={styles.highlightSwatch}
                style={{ background: value }}
                data-active={isActive}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyColor(value)}
              >
                {isActive && <CrossIcon className={styles.highlightSwatchCross} style={{ width: 10, height: 10 }} />}
              </button>
            );
          })}
        </div>
      }
    >
      <ToolbarButton
        name={t("editor.highlight")}
        icon={
          <span
            style={{
              display: "inline-flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 2,
            }}
          >
            <HighlightIcon style={{ width: 13, height: 13 }} />
            <span
              style={{
                width: 14,
                height: 3,
                borderRadius: 2,
                background: activeColor ?? "transparent",
              }}
            />
          </span>
        }
        active={isHighlightActive}
      />
    </Popover>
  );
}

// the default swatch is the text's own colour (dark in light mode, light in dark mode); picking it, or the active colour again, removes the colour mark
const DEFAULT_COLOR = "currentColor";

const FONT_COLORS = [{ key: "default", value: DEFAULT_COLOR },
  { key: "red", value: "#ef4444" },
  { key: "orange", value: "#f97316" },
  { key: "yellow", value: "#eab308" },
  { key: "green", value: "#22c55e" },
  { key: "blue", value: "#3b82f6" },
  { key: "purple", value: "#a855f7" },
  { key: "pink", value: "#ec4899" },
];

export function ToolbarFontColor({ editor }: Props) {
  const { t } = useTranslation("boards");
  const [open, setOpen] = useState(false);
  const { activeColor } = useEditorState({
    editor,
    selector: (ctx) => ({
      activeColor: ctx.editor?.getAttributes("textStyle").color as string | undefined,
    }),
  }) ?? { activeColor: undefined };

  function applyColor(color: string) {
    if (color === DEFAULT_COLOR || color === activeColor) {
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
          {FONT_COLORS.map(({ key, value }) => {
            const isActive = !activeColor ? value === DEFAULT_COLOR : activeColor === value;
            const isRemovable = isActive && value !== DEFAULT_COLOR;
            const label = isRemovable ? t("editor.removeFontColor") : t(`editor.colors.${key}`);

            return (
              <button
                key={value}
                title={label}
                aria-label={label}
                className={styles.highlightSwatch}
                style={{ background: value }}
                data-active={isActive}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => applyColor(value)}
              >
                {isRemovable && <CrossIcon className={`${styles.highlightSwatchCross} ${styles.highlightSwatchCrossLight}`} style={{ width: 10, height: 10 }} />}
              </button>
            );
          })}
        </div>
      }
    >
      <ToolbarButton
        name={t("editor.fontColor")}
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
  const { t } = useTranslation("boards");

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
      <ToolbarButton
        name={t("editor.link.button")}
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
  const { t } = useTranslation("boards");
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
        {t("editor.link.label")}
      </label>
      <div className={styles.toolbarPopoverBar}>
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
            aria-label={t("editor.link.removeLabel")}
          >
            {t("editor.link.remove")}
          </ToolbarPopoverButton>
        ) : null}
        <ToolbarPopoverButton type="submit" primary>
          {t("editor.link.add")}
        </ToolbarPopoverButton>
      </div>
    </form>
  );
}
