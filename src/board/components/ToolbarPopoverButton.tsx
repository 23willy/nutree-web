import clsx from "clsx";
import { ComponentProps } from "react";
import styles from "./Toolbar.module.css";

type Props = ComponentProps<"button"> & {
  primary?: boolean;
};

// Text button inside toolbar popovers, built from the Liveblocks toolbar button classes so it matches their size and feel
export function ToolbarPopoverButton({ primary, className, children, ...props }: Props) {
  return (
    <button
      type="button"
      data-variant="toolbar"
      className={clsx("lb-button", primary && styles.toolbarPopoverPrimary, className)}
      {...props}
    >
      <span className="lb-button-label">{children}</span>
    </button>
  );
}
