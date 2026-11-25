import type { NextRequest } from "next/server";
import { deepMerge } from "@/core/settings/utils/deepMerge"
import { STORAGE_KEYS } from "@/lib/storageKeys";

import englishBoards from "./english/boards.json";
import englishChat from "./english/chat.json";
import englishCommon from "./english/common.json";
import englishDashboard from "./english/dashboard.json";
import englishFaq from "./english/faq.json";
import englishFeedback from "./english/feedback.json";
import englishMap from "./english/map.json";
import englishOnboarding from "./english/onboarding.json";
import englishSettings from "./english/settings.json";

import germanBoards from "./german/boards.json";
import germanChat from "./german/chat.json";
import germanCommon from "./german/common.json";
import germanDashboard from "./german/dashboard.json";
import germanFaq from "./german/faq.json";
import germanFeedback from "./german/feedback.json";
import germanMap from "./german/map.json";
import germanOnboarding from "./german/onboarding.json";
import germanSettings from "./german/settings.json";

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
    map: { English: englishMap, German: germanMap },
    onboarding: { English: englishOnboarding, German: germanOnboarding },
    settings: { English: englishSettings, German: germanSettings },
}

export type Namespace = keyof typeof namespaces;
export type Messages<N extends Namespace> = (typeof namespaces)[N]["English"];

export type LanguagePreference = "Default" | Locale;

export function isLanguagePreference(value: unknown): value is LanguagePreference {
    return value === "Default" || LOCALES.includes(value as Locale);
}

//
export function localeFromTag(tag: string | undefined): Locale | undefined {
    return LOCALES.find((locale) => LOCALE_META[locale].tag === tag);
}

// returns the locale a request prefers: the language picked in settings first, then the browser languages, else english.
export function preferredLanguage(request: NextRequest): Locale {
    const picked = localeFromTag(request.cookies.get(STORAGE_KEYS.language)?.value);

    if (picked) {
        return picked;
    }

    const browserTags = request.headers.get("accept-language")?.split(",") ?? [];

    for (const entry of browserTags) {
        const locale = localeFromTag(entry.trim().slice(0, 2).toLowerCase());

        if (locale) {
            return locale;
        }
    }

    return BASE_LOCALE;
}

// substitutes {name} placeholders; an unmatched one is left visible so a missing variable shows up
// in the ui instead of silently blanking the sentence around it.
export function interpolate(template: string, vars?: Record<string, string | number>): string {
    if (!vars) return template;

    return template.replace(/\{(\w+)\}/g, (match, name: string) =>
        name in vars ? String(vars[name]) : match
    );
}

// one namespaces locales + fallback to en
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

