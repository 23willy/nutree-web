// modified from the Liveblocks Tiptap example (Apache-2.0) - https://github.com/liveblocks/liveblocks
import {CSSProperties, ReactNode, useEffect, useState} from "react";

import { useOnlineUsers } from "@/features/board/collaboration.client";
import { ToolbarSeparator, ToolbarTooltip } from "./ToolbarPopoverButton";

import { useTranslation } from "@/features/settings/hooks/useTranslation";

import { initials } from "@/features/board/utils/initials";

import styles from "./Avatars.module.css";
import {useConnectionState} from "@/features/board/hocuspocus/client";
import {CloudOff} from "lucide-react";

const OFFLINE_GRACE = 2_000;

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

export function ConnectionStatus() {
    const { online, unsaved } = useConnectionState();

    return online ? null : <OfflineNotice unsaved={unsaved}></OfflineNotice>
}

function OfflineNotice({ unsaved }: { unsaved: boolean }) {
    const { t } = useTranslation("boards");
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setVisible(true), OFFLINE_GRACE);
        return () => clearTimeout(timer);
    }, []);

    if (!visible) {
        return null;
    }

    return (
        <>
        <span className={styles.offline} role="status">
          <CloudOff aria-hidden="true" className={styles.offlineIcon} />
            {unsaved ? t("header.offlineUnsaved") : t("header.offline")}
        </span>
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
