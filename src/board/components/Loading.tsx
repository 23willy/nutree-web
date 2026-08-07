import Image from "next/image";
import styles from "./Loading.module.css";

// TODO: add better animation. something like raiding your fridge... etc.

export function Loading() {
  return (
    <div className={styles.loading}>
      {/* unoptimized: the image optimizer does not serve SVGs */}
      <Image src="https://liveblocks.io/loading.svg" alt="Loading" width={64} height={64} unoptimized />
    </div>
  );
}
