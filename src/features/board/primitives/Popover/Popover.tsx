// modified from the Liveblocks Tiptap example (Apache-2.0) - https://github.com/liveblocks/liveblocks
import * as RadixPopover from "@radix-ui/react-popover";
import { CSSProperties, ReactNode } from "react";
import { spring as springEasing } from "motion/react";
import { spring } from "@/lib/springs";
import styles from "./Popover.module.css";

interface Props
  extends RadixPopover.PopoverProps,
    Pick<
      RadixPopover.PopoverContentProps,
      "side" | "sideOffset" | "align" | "alignOffset"
    > {
  content: ReactNode;
  aboveOverlay?: boolean;
}

// open and close timings from the moderate spring, like the app's other popups.
const POPOVER_ENTER = String(springEasing(spring.moderate.duration, spring.moderate.bounce));
const POPOVER_EXIT = String(springEasing(spring.moderate.exit.duration, spring.moderate.bounce));

export function Popover({
  content,
  children,
  side,
  sideOffset,
  align,
  alignOffset,
  aboveOverlay,
  ...props
}: Props) {
  return (
    <RadixPopover.Root {...props}>
      <RadixPopover.Trigger asChild>{children}</RadixPopover.Trigger>
      <RadixPopover.Portal>
        <RadixPopover.Content
          className={`${styles.popover} tiptap-root`}
          collisionPadding={10}
          side={side}
          sideOffset={sideOffset}
          align={align}
          alignOffset={alignOffset}
          style={
            {
              zIndex: aboveOverlay ? "var(--z-overlay)" : undefined,
              "--popover-enter": POPOVER_ENTER,
              "--popover-exit": POPOVER_EXIT,
            } as CSSProperties
          }
        >
          {content}
        </RadixPopover.Content>
      </RadixPopover.Portal>
    </RadixPopover.Root>
  );
}
