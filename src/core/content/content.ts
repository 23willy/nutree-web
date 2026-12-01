"use client";

import { useMemo } from "react";
import gsap from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { spring } from "@/lib/springs";
import { deepMerge } from "@/core/settings/utils/deepMerge";
import { useLocale } from "@/core/settings/hooks/useTranslation";
import type { Locale } from "@/locales/registry";

gsap.registerPlugin(ScrollToPlugin);

export interface ContentStructure {
    sections: { id: string; sections: string[] }[];
}

export interface ContentSubsectionText {
    title: string;
    body?: string;
}

export interface ContentSectionText extends ContentSubsectionText {
    sections?: Record<string, ContentSubsectionText>;
}

export interface ContentText {
    title: string;
    subtitle?: string;
    sections: Record<string, ContentSectionText>;
}

export type PartialContentSectionText = Partial<ContentSubsectionText> & { sections?: Record<string, Partial<ContentSubsectionText>> };

export type PartialContentText = Partial<Omit<ContentText, "sections">> & { sections?: Record<string, PartialContentSectionText> };

// one page: text per language (english complete, others partial) + section order from en.json
export interface ContentSource {
    slug: string;
    structure: ContentStructure;
    text: { English: ContentText } & Partial<Record<Locale, PartialContentText>>;
}

export interface ContentGroup {
    name: string;
    pages: ContentSource[];
}

export interface ContentSubsection {
    id: string;
    number: string;
    title: string;
    body: string;
}

export type ContentSection = ContentSubsection & { sections: ContentSubsection[] };

export interface ContentPage {
    slug: string;
    title: string;
    subtitle: string;
    sections: ContentSection[];
}

// page in one language: missing text falls back to english, sections numbered (1., 2.1)
export function resolveContentPage({ slug, structure, text }: ContentSource, locale: Locale): ContentPage {
    const override = text[locale];
    const merged = override
        ? deepMerge(text.English as unknown as Record<string, unknown>, override as Record<string, unknown>) as unknown as ContentText
        : text.English;

    return {
        slug,
        title: merged.title ?? "",
        subtitle: merged.subtitle ?? "",
        sections: structure.sections.map(({ id, sections }, index) => {
            const section = merged.sections[id];

            return {
                id,
                number: `${index + 1}.`,
                title: section?.title ?? "",
                body: section?.body ?? "",
                sections: sections.map((subId, subIndex) => ({
                    id: `${id}-${subId}`,
                    number: `${index + 1}.${subIndex + 1}`,
                    title: section?.sections?.[subId]?.title ?? "",
                    body: section?.sections?.[subId]?.body ?? ""
                }))
            };
        })
    };
}

export function useContentPages(sources: ContentSource[]): ContentPage[] {
    const locale = useLocale();

    return useMemo(() => sources.map((source) => resolveContentPage(source, locale)), [sources, locale]);
}

// page scroll timing: slow spring duration, eases out without overshoot
export const PAGE_SCROLL = { duration: spring.slow.duration, ease: "power3.out" } as const;

// scrolls the window to y on PAGE_SCROLL, snapping under reduced motion and handing control back the moment the reader scrolls.
export function scrollPageTo(y: number | Element, offsetY = 0, callbacks?: { onComplete?: () => void; onInterrupt?: () => void }) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    return gsap.to(window, {
        duration: reduceMotion ? 0 : PAGE_SCROLL.duration,
        ease: PAGE_SCROLL.ease,
        scrollTo: { y, offsetY, autoKill: true },
        ...callbacks
    });
}
