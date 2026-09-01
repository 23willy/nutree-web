import Image from "next/image";

import { useOthers, useSelf } from "@liveblocks/react/suspense";

import { initials } from "@/board/initials";

import styles from "./Avatars.module.css";

export function Avatars() {
  const users = useOthers();
  const currentUser = useSelf();

  return (
    <div className={styles.avatars}>
      {users.map(({ connectionId, info }) => {
        return (
          <Avatar key={connectionId} picture={info.avatar} name={info.name} />
        );
      })}

      {currentUser && (
        <div className="relative ml-8 first:ml-0">
          <Avatar
            picture={currentUser.info.avatar} name={currentUser.info.name}
          />
        </div>
      )}
    </div>
  );
}

export function Avatar({ picture, name }: { picture?: string; name: string }) {
  return (
    <div className={styles.avatar} data-tooltip={name} role="img" aria-label={name}>
        {picture ? (
            <Image
                alt=""
                src={picture}
                width={36}
                height={36}
                className={styles.avatar_picture}
            />
        ) : (
            <span className={styles.avatar_initials} aria-hidden="true">
            {initials(name)}
          </span>
        )}
    </div>
  );
}
