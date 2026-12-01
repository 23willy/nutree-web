import { useEffect } from "react";
import { useAuthStore } from "@/features/auth/stores/AuthStore";
import { useUserStore } from "@/features/user/stores/UserStore";
import { useSettingsStore } from "@/features/settings/stores/SettingsStore";

/**
 * Orchestrates profile persistence across the three storage tiers:
 *   Tier 1 — Zustand in-memory (always)
 *   Tier 2 — localStorage (if allowLocalStorage) — handled by Zustand persist
 *   Tier 3 — Server (if allowServerSync) — stubbed until API is ready
 *
 * Call once at the app root after login.
 */
export function useProfileSync() {
    const current = useAuthStore((state) => state.current);
    const allowServerSync = useSettingsStore((state) => state.allowServerSync);

    // On login: hydrate profile from server if sync is enabled
    useEffect(() => {
        if (!current || !allowServerSync) return;

        // TODO: fetch profile from API using current.$id as the key,
        // then store it via useUserStore.getState().setProfile(profile)
        // Example:
        // fetchProfile(current.$id).then((profile) => {
        //     if (profile) useUserStore.getState().setProfile(profile);
        // });
    }, [current, allowServerSync]);
}

/**
 * Call when the user explicitly enables server sync (allowServerSync toggled ON).
 * Pushes the current in-memory profile up to the server.
 */
export async function pushProfileToServer(userId: string): Promise<void> {
    const profile = useUserStore.getState();

    // TODO: POST profile to API
    // also copy profile.name onto the appwrite account

    void userId;
    void profile;
}

/**
 * Call when the user disables server sync (allowServerSync toggled OFF).
 * Deletes their profile from the server.
 */
export async function deleteProfileFromServer(userId: string): Promise<void> {
    // TODO: DELETE profile from API
    // Example:
    // await deleteProfile(userId);

    void userId;
}