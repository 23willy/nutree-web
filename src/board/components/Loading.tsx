import styles from "./Loading.module.css";

// TODO: add better animation. something like raiding your fridge... etc.

export function Loading() {
  return (
    <div className={styles.loading}>
      <img src="https://liveblocks.io/loading.svg" alt="Loading" />
    </div>
  );
}
