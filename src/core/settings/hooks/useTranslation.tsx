"use client";

import {
    BASE_LOCALE,
    Messages,
    messagesFor,
    Namespace,
    type Locale,
    localeFromTag
} from "@/locales/registry";
import { useCallback, useMemo } from "react";
import {useParams, usePathname} from "next/navigation";

// walks a dotted key ("appearance.language.title") through the nested message object.
export function valueAt(messages: Record<string, unknown>, key: string): string | undefined {
    return key.split(".").reduce<unknown>(
        (value, part) =>
            value && typeof value === "object" ? (value as Record<string, unknown>)[part] : undefined,
        messages
    ) as string | undefined;
}

// substitutes {name} placeholders; an unmatched one is left visible so a missing variable shows up
// in the ui instead of silently blanking the sentence around it.
export function interpolate(template: string, vars?: Record<string, string | number>): string {
    if (!vars) return template;

    return template.replace(/\{(\w+)\}/g, (match, name: string) =>
        name in vars ? String(vars[name]) : match
    );
}

// locale of the current route
export function useLocale(): Locale {
    const { lang } = useParams<{ lang: string }>();
    return localeFromTag(lang) ?? BASE_LOCALE;
}

export function useRoutePathname(): string {
    const pathname = usePathname();
    const segments = pathname.split("/");

    if (!localeFromTag(segments[1])) {
        return pathname;
    }
    return "/" + segments.slice(2).join("/");
}

// typed access to one namespace in the active locale; the registry deep-merges it over english,
// so messages resolve synchronously and a missing translation falls back key by key.
export function useTranslation<N extends Namespace>(namespace: N) {
    const locale = useLocale();
    const translations = useMemo(() => messagesFor(locale, namespace), [locale, namespace]);

    const t = useCallback(
        (key: string, vars?: Record<string, string | number>) => {
            if (!key) return "";

            return interpolate(valueAt(translations as Record<string, unknown>, key) ?? key, vars);
        },
        [translations]
    );

    // Note: use translations for static access / predefined keys
    // Note: use t to get/set typed translations / dynamic access
    // Note: use rt to get the resolved key or literal
    return {
        translations: translations as Messages<N>,
        t,
        rt: t
    };

}
