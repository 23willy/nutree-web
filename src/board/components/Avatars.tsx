import type { CSSProperties, ReactNode } from "react";

import { useOnlineUsers } from "@/board/collaboration.client";
import { ToolbarSeparator, ToolbarTooltip } from "./ToolbarPopoverButton";

import { useTranslation } from "@/core/settings/hooks/useTranslation";

import { initials } from "@/board/initials";

import styles from "./Avatars.module.css";

const MAX_VISIBLE = 3;

// avatars of everyone else on the board, the first three plus a +n
export function Avatars() {
  const { t } = useTranslation("boards");
  const online = useOnlineUsers();

  if (online.length === 0) {
    return null;
  }

  const hidden = online.slice(MAX_VISIBLE);

  return (
    <>
      <div className={styles.avatars} role="group" aria-label={t("header.online", { count: online.length })}>
        {online.slice(0, MAX_VISIBLE).map((user) => (
          <Avatar key={user.id} label={user.name} style={{ background: user.color }}>
            {initials(user.name)}
          </Avatar>
        ))}
        {hidden.length > 0 && (
          <Avatar label={hidden.map((user) => user.name).join(", ")} className={styles.more}>
            +{hidden.length}
          </Avatar>
        )}
      </div>
      <ToolbarSeparator />
    </>
  );
}

// avatar with its name in the same tooltip as the toolbar buttons
function Avatar({ label, className, style, children }: { label: string; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <ToolbarTooltip content={label}>
      <span className={`${styles.avatar} ${className ?? ""}`} style={style} role="img" aria-label={label}>
        <span aria-hidden="true">{children}</span>
      </span>
    </ToolbarTooltip>
  );
}
