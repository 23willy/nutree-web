import clsx from "clsx";
import Link from "next/link";
import { ComponentProps, ReactNode, Ref } from "react";
import styles from "./Button.module.css";

interface Props {
  variant?: "primary" | "secondary" | "subtle" | "destructive";
  icon?: ReactNode;
  ref?: Ref<HTMLButtonElement>;
}

export function Button({
  variant = "primary",
  icon,
  children,
  className,
  ref,
  ...props
}: ComponentProps<"button"> & Props) {
  return (
    <button
      ref={ref}
      className={clsx(
        className,
        styles.button,
        icon && !children ? styles.iconButton : undefined,
        {
          [styles.buttonPrimary]: variant === "primary",
          [styles.buttonSecondary]: variant === "secondary",
          [styles.buttonSubtle]: variant === "subtle",
          [styles.buttonDestructive]: variant === "destructive",
        }
      )}
      {...props}
    >
      {icon && <span className={styles.icon}>{icon}</span>}
      {children && <span className={styles.label}>{children}</span>}
    </button>
  );
}

export function LinkButton({
  variant = "primary",
  icon,
  children,
  className,
  ...props
}: ComponentProps<typeof Link> & Props) {
  return (
    <Link
      className={clsx(
        className,
        styles.button,
        icon && !children ? styles.iconButton : undefined,
        {
          [styles.buttonPrimary]: variant === "primary",
          [styles.buttonSecondary]: variant === "secondary",
          [styles.buttonSubtle]: variant === "subtle",
          [styles.buttonDestructive]: variant === "destructive",
        }
      )}
      {...props}
    >
      {icon && <span className={styles.icon}>{icon}</span>}
      {children && <span className={styles.label}>{children}</span>}
    </Link>
  );
}