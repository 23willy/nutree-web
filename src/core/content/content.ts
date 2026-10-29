"use client";

import { useMemo } from "react";
import gsap from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { spring } from "@/lib/springs";
import { deepMerge } from "@/core/settings/utils/deepMerge";
import { interpolate, useLocale } from "@/core/settings/hooks/useTranslation";
import type { Locale } from "@/locales/registry";

gsap.registerPlugin(ScrollToPlugin);

export interface ContentStructure {
    order: number;
    sections: string[];
    values: Record<string, string>;
}

export interface ContentSectionText {
    title: string;
    body?: string;
}

export interface ContentText {
    title: string;
    subtitle?: string;
    sections: Record<string, ContentSectionText>;
}

export type PartialContentText = Partial<Omit<ContentText, "sections">> & { sections?: Record<string, Partial<ContentSectionText>> };

// one page folder under src/content/<group>/<slug>/: its structure plus one text per language, english complete, others may lag key by key.
export interface ContentSource {
    slug: string;
    structure: ContentStructure;
    text: { English: ContentText } & Partial<Record<Locale, PartialContentText>>;
}

// a folder of pages that share a sidebar and a next-page order (legal, later about).
export interface ContentGroup {
    name: string;
    pages: ContentSource[];
}

export type ContentSection = Required<ContentSectionText> & { id: string };

export interface ContentPage {
    slug: string;
    title: string;
    subtitle: string;
    sections: ContentSection[];
}

// one page in a locale: its text deep-merged over english so a missing translation falls back key by key, sections in the structure's order, {name} placeholders filled from the structure's values.
export function resolveContentPage({ slug, structure, text }: ContentSource, locale: Locale): ContentPage {
    const override = text[locale];
    const merged = override
        ? deepMerge(text.English as unknown as Record<string, unknown>, override as Record<string, unknown>) as unknown as ContentText
        : text.English;
    const fill = (value: string | undefined) => interpolate(value ?? "", structure.values);

    return {
        slug,
        title: fill(merged.title),
        subtitle: fill(merged.subtitle),
        sections: structure.sections.map((id) => ({
            id,
            title: fill(merged.sections[id]?.title),
            body: fill(merged.sections[id]?.body)
        }))
    };
}

// pages in the active locale, re-resolved only when the sources or the locale change.
export function useContentPages(sources: ContentSource[]): ContentPage[] {
    const locale = useLocale();

    return useMemo(() => sources.map((source) => resolveContentPage(source, locale)), [sources, locale]);
}

// page scrolls are the largest thing that moves, so they ride the slow tier's duration; "power3.out" decelerates into the target like the critically damped tiers and never overshoots.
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
