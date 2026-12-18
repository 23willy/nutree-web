// modified from the Liveblocks Tiptap example (Apache-2.0) - https://github.com/liveblocks/liveblocks
import clsx from "clsx";
import { ChangeEvent, ComponentProps, useCallback } from "react";
import { CheckIcon } from "@/features/board/icons";
import styles from "./Checkbox.module.css";

interface Props extends ComponentProps<"div"> {
  onValueChange?: (value: boolean) => void;
  checked: boolean;
  name?: string;
  disabled?: boolean;
}

export function Checkbox({
  onValueChange = () => {},
  checked = false,
  name,
  disabled = false,
  id,
  className,
  ...props
}: Props) {
  const handleChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      onValueChange(event.target.checked);
    },
    [onValueChange]
  );

  return (
    <div className={clsx(className, styles.container)} {...props}>
      <input
        className={styles.input}
        type="checkbox"
        name={name}
        id={id}
        checked={checked}
        onChange={handleChange}
        disabled={disabled}
      />
      <span className={styles.checkbox}>
        <CheckIcon className={styles.checkboxIcon} />
      </span>
    </div>
  );
}
