import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

// Hydration guard: false during SSR and the initial client render, true after mount.
export function useMounted() {
    return useSyncExternalStore(emptySubscribe, () => true, () => false);
}
