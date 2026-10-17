import { deepMerge } from "@/core/settings/utils/deepMerge"

import englishBoards from "./english/boards.json";
import englishChat from "./english/chat.json";
import englishCommon from "./english/common.json";
import englishDashboard from "./english/dashboard.json";
import englishFaq from "./english/faq.json";
import englishFeedback from "./english/feedback.json";
import englishImprint from "./english/imprint.json";
import englishMap from "./english/map.json";
import englishOnboarding from "./english/onboarding.json";
import englishSettings from "./english/settings.json";
import englishTermsOfService from "./english/termsOfService.json";

import germanBoards from "./german/boards.json";
import germanChat from "./german/chat.json";
import germanCommon from "./german/common.json";
import germanDashboard from "./german/dashboard.json";
import germanFaq from "./german/faq.json";
import germanFeedback from "./german/feedback.json";
import germanImprint from "./german/imprint.json";
import germanMap from "./german/map.json";
import germanOnboarding from "./german/onboarding.json";
import germanSettings from "./german/settings.json";
import germanTermsOfService from "./german/termsOfService.json";

export const LOCALE_META = {
    English: { tag: "en", endonym: "English" },
    German: { tag: "de", endonym: "Deutsch" }
}

export type Locale = keyof typeof LOCALE_META;

export const LOCALES = Object.keys(LOCALE_META) as Locale[];

export const BASE_LOCALE = "English";

const namespaces = {
    boards: { English: englishBoards, German: germanBoards },
    chat: { English: englishChat, German: germanChat },
    common: { English: englishCommon, German: germanCommon },
    dashboard: { English: englishDashboard, German: germanDashboard },
    faq: { English: englishFaq, German: germanFaq },
    feedback: { English: englishFeedback, German: germanFeedback },
    imprint: { English: englishImprint, German: germanImprint },
    map: { English: englishMap, German: germanMap },
    onboarding: { English: englishOnboarding, German: germanOnboarding },
    settings: { English: englishSettings, German: germanSettings },
    termsOfService: { English: englishTermsOfService, German: germanTermsOfService }
}

export type Namespace = keyof typeof namespaces;
export type Messages<N extends Namespace> = (typeof namespaces)[N]["English"];

export type LanguagePreference = "Default" | Locale;

export function resolveLocale(preference: LanguagePreference): Locale {
    return preference === "Default" ? BASE_LOCALE : preference;
}

export function isLanguagePreference(value: unknown): value is LanguagePreference {
    return value === "Default" || LOCALES.includes(value as Locale);
}

export function messagesFor<N extends Namespace>(locale: Locale, namespace: N): Messages<N> {
    const base = namespaces[namespace].English;

    if (locale === BASE_LOCALE) {
        return base;
    }

    const row = namespaces[namespace] as Partial<Record<Locale, Record<string, unknown>>>;
    const override = row[locale];

    if (!override) {
        return base;
    }

    return deepMerge(base as Record<string, unknown>, override) as Messages<N>;
}

