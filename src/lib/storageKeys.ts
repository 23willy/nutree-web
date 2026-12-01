import { setOnboardingCompleteCookie } from "@/features/auth/auth.constants";

// every key nutree writes to web storage; one place so names stay uniform and clear/opt-out can enumerate them.
export const STORAGE_KEYS = {
    consent: "nutree_consent",
    settings: "nutree_settings",
    user: "nutree_user",
    map: "nutree_map",
    apiKeys: "nutree_api_keys",
    theme: "nutree_theme",
    language: "nutree_language",
    boardRoleChanged: "nutree_board_role_changed",
    chat: "nutree_chat",
    recipes: "nutree_recipes",
    modelStats: "nutree_model_stats"
} as const;

// pre-rename localStorage keys mapped to their new names; drop once no real users still carry them.
const LEGACY_KEYS: Record<string, string> = {
    consent_decision: STORAGE_KEYS.consent,
    "settings-store": STORAGE_KEYS.settings,
    "user-store": STORAGE_KEYS.user,
    mapStore: STORAGE_KEYS.map,
    "apikey-store": STORAGE_KEYS.apiKeys,
    theme: STORAGE_KEYS.theme,
};

// moves legacy keys to their new names once; runs on import, so before any store importing this hydrates.
function migrateLegacyKeys(): void {
    if (typeof window === "undefined") return;
    try {
        for (const [legacy, current] of Object.entries(LEGACY_KEYS)) {
            const value = window.localStorage.getItem(legacy);
            if (value === null) continue;
            if (window.localStorage.getItem(current) === null) window.localStorage.setItem(current, value);
            window.localStorage.removeItem(legacy);
        }
    } catch (error) {
        console.warn("[storageKeys] Failed to migrate legacy keys — storage may be blocked:", error);
    }
}

migrateLegacyKeys();

// the local storage entries listed under settings and local storage on the your-data page
const LOCAL_DATA_KEYS = [STORAGE_KEYS.theme, STORAGE_KEYS.settings, STORAGE_KEYS.user, STORAGE_KEYS.map, STORAGE_KEYS.apiKeys, STORAGE_KEYS.chat, STORAGE_KEYS.recipes, STORAGE_KEYS.modelStats];

// deletes the settings and local storage entries from this device, marks onboarding as not done, then reloads the page
export function deleteAllLocalData(): void {
    try {
        for (const key of LOCAL_DATA_KEYS) window.localStorage.removeItem(key);
    } catch (error) {
        console.warn("[storageKeys] Failed to delete local data:", error);
    }

    document.cookie = [STORAGE_KEYS.language + "=", "path=/", "SameSite=Lax", "Secure", "max-age=0"].join("; ");
    setOnboardingCompleteCookie(false);
    window.location.reload();
}
