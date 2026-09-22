import type { CSSProperties, ReactNode } from "react";

import { useOthers, useSelf } from "@liveblocks/react/suspense";
import { Toolbar } from "@liveblocks/react-tiptap";
import { Tooltip as RadixTooltip } from "radix-ui";

import { useTranslation } from "@/core/settings/hooks/useTranslation";

import { initials } from "@/board/initials";

import styles from "./Avatars.module.css";

const MAX_VISIBLE = 3;

type OnlineUser = { id: string; name: string; color: string };

function sameUsers(a: OnlineUser[], b: OnlineUser[]): boolean {
  return a.length === b.length && a.every((user, index) => user.id === b[index].id && user.name === b[index].name && user.color === b[index].color);
}

// others in the room deduped by user id, only re-renders on join and leave
export function Avatars() {
  const { t } = useTranslation("boards");
  const selfId = useSelf((me) => me.id);
  const others = useOthers((others) => others.map(({ id, info }) => ({ id, name: info.name, color: info.color })), sameUsers);

  const online = [...new Map(others.filter((user) => user.id !== selfId).map((user) => [user.id, user])).values()];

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
      <Toolbar.Separator />
    </>
  );
}

// liveblocks tooltip classes so it matches the toolbar tooltips, provider comes from the toolbar
function Avatar({ label, className, style, children }: { label: string; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <RadixTooltip.Root disableHoverableContent>
      <RadixTooltip.Trigger asChild>
        <span className={`${styles.avatar} ${className ?? ""}`} style={style} role="img" aria-label={label}>
          <span aria-hidden="true">{children}</span>
        </span>
      </RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content className="lb-root lb-portal lb-tooltip" side="top" align="center" sideOffset={6} collisionPadding={10}>
          {label}
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  );
}
