// modified from the Liveblocks Tiptap example (Apache-2.0) - https://github.com/liveblocks/liveblocks
import clsx from "clsx";
import { ComponentProps, Ref } from "react";
import styles from "./Input.module.css";

export function Input({
  className,
  ref,
  ...props
}: ComponentProps<"input"> & { ref?: Ref<HTMLInputElement> }) {
  return <input ref={ref} className={clsx(className, styles.input)} {...props} />;
}