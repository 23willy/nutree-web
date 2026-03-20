import {useSettingsStore} from "@/settings/stores/SettingsStore";

export function usePrivacyPreferences() {

    // Optional cookies
    const allowOptionalCookies = useSettingsStore((state) => state.allowOptionalCookies);
    const setAllowOptionalCookies = useSettingsStore((state) => state.setAllowOptionalCookies);

    // Analytics
    const allowAnalytics = useSettingsStore((state) => state.allowAnalytics);
    const setAllowAnalytics = useSettingsStore((state) => state.setAllowAnalytics);

    // Local Storage
    const allowLocalStorage = useSettingsStore((state) => state.allowLocalStorage);
    const setAllowLocalStorage = useSettingsStore((state) => state.setAllowLocalStorage);

    return {
        allowOptionalCookies,
        allowAnalytics,
        allowLocalStorage,
        setAllowOptionalCookies,
        setAllowAnalytics,
        setAllowLocalStorage
    };
}