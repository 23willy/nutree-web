import { useLanguage } from "@/core/settings/hooks/useLanguage";
import { useEffect, useState } from "react";
import { deepMerge } from "@/core/settings/utils/deepMerge";

import englishCommon from "@/locales/english/common.json";
import englishSettings from "@/locales/english/settings.json";
import englishLegal from "@/locales/english/legal.json";
import englishFeedback from "@/locales/english/feedback.json";
import englishImprint from "@/locales/english/imprint.json";
import englishOnboarding from "@/locales/english/onboarding.json";
import englishMap from "@/locales/english/map.json";
import englishDashboard from "@/locales/english/dashboard.json";
import englishTermsOfService from "@/locales/english/termsOfService.json";
import englishFaq from "@/locales/english/faq.json";
import englishChat from "@/locales/english/chat.json";
import englishBoards from "@/locales/english/boards.json";

// Types for Namespaces and Languages
type Namespace = "settings" | "legal" | "common" | "feedback" | "imprint" | "onboarding" | "map" | "dashboard" | "termsOfService" | "faq" | "chat" | "boards";
type Language = "english" | "german";

type Translations = Record<string, unknown>;

const englishDefaults: Record<Namespace, Translations> = {
    common: englishCommon,
    settings: englishSettings,
    legal: englishLegal,
    feedback: englishFeedback,
    imprint: englishImprint,
    onboarding: englishOnboarding,
    map: englishMap,
    dashboard: englishDashboard,
    termsOfService: englishTermsOfService,
    faq: englishFaq,
    chat: englishChat,
    boards: englishBoards,
};

// Mapping of Namespaces to their types -> allows type safe access
type TranslationsByNamespace = {
    common: typeof englishCommon;
    settings: typeof englishSettings;
    legal: typeof englishLegal;
    feedback: typeof englishFeedback;
    imprint: typeof englishImprint;
    onboarding: typeof englishOnboarding;
    map: typeof englishMap;
    dashboard: typeof englishDashboard;
    termsOfService: typeof englishTermsOfService;
    faq: typeof englishFaq;
    chat: typeof englishChat;
    boards: typeof englishBoards;
}

// Normalization of either default or direct object into Translations format
function extractJson(mod: unknown): Translations {

    if ((typeof mod === "object") && mod !== null && "default" in mod) {
        const withDefault = mod as { default: unknown };
        return withDefault.default as Translations;
    }
    return mod as Translations;
}

// Recursive access for nested JSON values
function getNestedValue(obj: Record<string, unknown>, key: string): string | undefined {
    return key.split(".").reduce<unknown>((acc, part) => {
        if(acc && typeof acc === "object") return (acc as Record<string, unknown>)[part];
        return undefined;
    }, obj) as string | undefined;
}

// Load translations dynamically based on language and namespace
async function loadTranslations(
    language: Language,
    namespace: Namespace
): Promise<Translations> {
    try {
        const mod = await import(`@/locales/${language.toLowerCase()}/${namespace}.json`);
        return extractJson(mod);
    } catch {
        return {};
    }
}

// Hook for using translations in views, including a fallback mechanism
export function useTranslation<T extends Namespace>(namespace: T) {
    const { language } = useLanguage();

    const loadKey = `${language}:${namespace}`;
    const [loaded, setLoaded] = useState<{ key: string; translations: Translations }>(
        () => ({ key: "", translations: englishDefaults[namespace] ?? {} })
    );
    const translations = loaded.translations;
    // Loading until the async import for the current language/namespace has landed
    const isLoading = loaded.key !== loadKey;

    useEffect(() => {
        let isCancelled = false;

        const setIfNotCancelled = (next: Translations) => {
            if (!isCancelled) {
                setLoaded({ key: loadKey, translations: next });
            }
        }

        const run = async () => {
            try {
                const english = await loadTranslations("english", namespace);

                if (language === "English" || language === "Default") {
                    setIfNotCancelled(english);
                    return;
                }

                const current = await loadTranslations(language as Language, namespace);
                setIfNotCancelled(deepMerge(english, current));

            } catch (error) {
                console.error(`[useTranslation] Failed to load English fallback for "${namespace}":`, error);
                setIfNotCancelled({});
            }

        };

        void run();

        return () => {
            isCancelled = true;
        }

    }, [language, namespace, loadKey]);

    const t = (key: string) => {
        if(!key) return "";
        return getNestedValue(translations as Record<string, unknown>, key) ?? key;
    }

    const rt = (value: string) => {
        if (!value) return value;
        return getNestedValue(translations as Record<string, unknown>, value) ?? value;
    }

    // Note: use translations for static access / predefined keys
    // Note: use t to get/set typed translations / dynamic access
    // Note: use rt to get the resolved key or literal

    return {
        translations: translations as TranslationsByNamespace[T],
        t,
        rt,
        isLoading
    };
}
