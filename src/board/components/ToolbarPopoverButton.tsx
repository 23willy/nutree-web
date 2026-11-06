import clsx from "clsx";
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type FocusEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Tooltip } from "radix-ui";
import { posToDOMRect } from "@tiptap/core";
import { useEditorState, type Editor } from "@tiptap/react";
import styles from "./Toolbar.module.css";

const GAP = 6;
const EDGE = 10;
const APPLE = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.userAgent);
const KEYS: Record<string, [title: string, key: string]> = {
  mod: APPLE ? ["Command", "⌘"] : ["Ctrl", "⌃"],
  shift: ["Shift", "⇧"],
  alt: ["Alt", "⌥"],
};

// a row of toolbar controls with one tooltip provider: role toolbar for screen readers, scrolls sideways instead of wrapping when narrow
export function Toolbar({ className, children, ...props }: ComponentProps<"div">) {
  return (
    <div role="toolbar" aria-orientation="horizontal" className={clsx(styles.toolbar, className)} {...props}>
      <Tooltip.Provider>{children}</Tooltip.Provider>
    </div>
  );
}

// true when focus moves to the editor, the toolbar or a popup opened from it (select, popover), so the floating toolbar stays open
function keepsFocus(editor: Editor, toolbar: HTMLElement | null, target: EventTarget | null) {
  return target instanceof Element && (target === editor.view.dom || !!toolbar?.contains(target) || !!target.closest("[data-radix-popper-content-wrapper]"));
}

// toolbar above a text selection: shows while text is selected and the editor or toolbar has focus, hidden while the selection is dragged, flips below when there is no room above
export function FloatingToolbar({ editor, className, ...props }: ComponentProps<"div"> & { editor: Editor | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const selection = useEditorState({ editor, selector: ({ editor: current }) => current ? { from: current.state.selection.from, to: current.state.selection.to } : null });
  const open = !!editor && !!selection && selection.from !== selection.to && focused && !dragging;

  useEffect(() => {
    if (!editor) {
      return;
    }

    const dom = editor.view.dom;
    const onFocus = () => setFocused(true);
    const onBlur = (event: globalThis.FocusEvent) => setFocused(keepsFocus(editor, ref.current, event.relatedTarget));
    const onPointerDown = () => setDragging(true);
    const onPointerUp = () => setDragging(false);

    dom.addEventListener("focus", onFocus);
    dom.addEventListener("blur", onBlur);
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointerup", onPointerUp);
    return () => {
      dom.removeEventListener("focus", onFocus);
      dom.removeEventListener("blur", onBlur);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
    };
  }, [editor]);

  useLayoutEffect(() => {
    if (!open || !editor || !selection) {
      return;
    }

    const place = () => {
      const toolbar = ref.current;
      if (!toolbar) {
        return;
      }

      const range = posToDOMRect(editor.view, selection.from, selection.to);
      const { width, height } = toolbar.getBoundingClientRect();
      const above = range.top - GAP - height;
      const top = above >= EDGE ? above : range.bottom + GAP;
      const left = Math.min(Math.max(range.left + range.width / 2 - width / 2, EDGE), window.innerWidth - width - EDGE);

      setPosition({ top, left });
    };

    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [open, editor, selection]);

  if (!open || !editor) {
    return null;
  }

  return createPortal(
    <Toolbar
      ref={ref}
      data-floating-toolbar=""
      className={clsx(styles.floatingToolbar, className)}
      style={position ? { top: position.top, left: position.left } : { visibility: "hidden" }}
      onBlur={(event: FocusEvent) => setFocused(keepsFocus(editor, ref.current, event.relatedTarget))}
      {...props}
    />,
    document.body,
  );
}

// thin vertical line between toolbar groups
export function ToolbarSeparator() {
  return <div role="separator" aria-orientation="vertical" className={styles.separator} />;
}

// dark tooltip above a toolbar control: the name plus its shortcut keys (Mod-Shift-Z → ⌘⇧Z on apple, ⌃⇧Z elsewhere)
export function ToolbarTooltip({ content, shortcut, children }: { content: ReactNode; shortcut?: string; children: ReactNode }) {
  return (
    <Tooltip.Root disableHoverableContent>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content className={styles.tooltip} side="top" align="center" sideOffset={GAP} collisionPadding={EDGE}>
          {content}
          {shortcut && (
            <kbd className={styles.shortcut}>
              {shortcut.split("-").map((key) => {
                const [title, symbol] = KEYS[key.toLowerCase()] ?? [key, key];
                return <abbr key={key} title={title}>{symbol}</abbr>;
              })}
            </kbd>
          )}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

type ButtonProps = ComponentProps<"button"> & { name: string; icon?: ReactNode; shortcut?: string; active?: boolean };

// toolbar button with its name and shortcut in a tooltip: active makes it a toggle (aria-pressed), children add a visible text label
export function ToolbarButton({ name, icon, shortcut, active, children, className, ...props }: ButtonProps) {
  return (
    <ToolbarTooltip content={name} shortcut={shortcut}>
      <button type="button" aria-label={children ? undefined : name} aria-pressed={active} className={clsx(styles.button, className)} {...props}>
        {icon && <span className={styles.icon}>{icon}</span>}
        {children && <span className={styles.buttonLabel}>{children}</span>}
      </button>
    </ToolbarTooltip>
  );
}

// text button inside toolbar popovers: the toolbar button look with a label, primary fills it
export function ToolbarPopoverButton({ primary, className, children, ...props }: ComponentProps<"button"> & { primary?: boolean }) {
  return (
    <button type="button" className={clsx(styles.button, primary && styles.toolbarPopoverPrimary, className)} {...props}>
      <span className={styles.buttonLabel}>{children}</span>
    </button>
  );
}
