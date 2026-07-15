import { useSettingsStore } from "@/core/settings/stores/SettingsStore";

export function useLanguage() {
    const language = useSettingsStore((state) => state.selectedLanguage);
    const setLanguage = useSettingsStore((state) => state.setSelectedLanguage);

    return {
        language,
        setLanguage
    };
}