"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from "react";
import Link from "next/link";
import { animate, useReducedMotion } from "motion/react";
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    useSidebar
} from "@/components/ui/sidebar";
import { spring } from "@/lib/springs";
import { scrollPageTo, useContentPages, type ContentPage, type ContentSource, type ContentSubsection } from "@/features/content/content";

// the section the reader is in (the last one whose top passed its own scroll-margin-top, the last one at the page's bottom, measured once per frame) and a scroll to any section that stops on that same margin, records the #hash so links and back work, and holds the highlight on its target while travelling instead of flicking through the sections on the way.
export function useSectionNav(ids: string[]) {
    const [spied, setSpied] = useState<string | undefined>(ids[0]);
    const [target, setTarget] = useState<string | null>(null);
    const tween = useRef<ReturnType<typeof scrollPageTo> | null>(null);

    useEffect(() => {
        let frame = 0;

        const measure = () => {
            frame = 0;
            const sections = ids.map((id) => document.getElementById(id)).filter((el) => el !== null);
            const root = document.documentElement;
            const scrollable = root.scrollHeight - window.innerHeight > 1;
            const atBottom = scrollable && window.innerHeight + window.scrollY >= root.scrollHeight - 1;

            let current = sections[0]?.id;
            for (const el of sections) {
                if (el.getBoundingClientRect().top - parseFloat(getComputedStyle(el).scrollMarginTop) <= 1) current = el.id;
            }

            setSpied(atBottom ? sections.at(-1)?.id : current);
        };

        const schedule = () => {
            if (!frame) frame = requestAnimationFrame(measure);
        };

        schedule();
        window.addEventListener("scroll", schedule, { passive: true });
        window.addEventListener("resize", schedule);

        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener("scroll", schedule);
            window.removeEventListener("resize", schedule);
        };
    }, [ids]);

    useEffect(() => () => {
        tween.current?.kill();
    }, []);

    const scrollToSection = useCallback((id: string) => {
        const el = document.getElementById(id);
        if (!el) return;

        history.pushState(null, "", `#${id}`);
        setTarget(id);

        tween.current?.kill();
        tween.current = scrollPageTo(el, parseFloat(getComputedStyle(el).scrollMarginTop), {
            onComplete: () => setTarget(null),
            onInterrupt: () => setTarget(null)
        });
    }, []);

    return { active: target ?? spied, scrollToSection };
}

const rowsOf = (container: HTMLElement) => container.querySelectorAll<HTMLElement>(":scope > [data-glide]");

// glides the menu's rows from where they sat to where a reorder put them whenever key changes (flip on offsetTop, which transforms don't move), on the moderate spring the section lists fold with; a resize observer keeps the resting spots current through those folds, reduced motion snaps.
export function useReorderGlide(containerRef: RefObject<HTMLElement | null>, key: string) {
    const tops = useRef(new Map<string, number>());
    const reduceMotion = useReducedMotion();

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const record = () => {
            for (const row of rowsOf(container)) tops.current.set(row.dataset.glide ?? "", row.offsetTop);
        };

        record();
        const observer = new ResizeObserver(record);
        observer.observe(container);

        return () => observer.disconnect();
    }, [containerRef]);

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        for (const row of rowsOf(container)) {
            const id = row.dataset.glide ?? "";
            const before = tops.current.get(id);
            const after = row.offsetTop;
            tops.current.set(id, after);

            if (before === undefined || before === after || reduceMotion) continue;
            // the old spot has to be on screen in the first painted frame; animate() only starts on the next one
            row.style.transform = `translateY(${before - after}px)`;
            animate(row, { y: [before - after, 0] }, spring.moderate);
        }
    }, [key, containerRef, reduceMotion]);
}

function SectionRow({ section, isActive, onSelect }: { section: ContentSubsection; isActive: boolean; onSelect: (id: string) => void }) {
    return (
        <SidebarMenuSubButton
            href={`#${section.id}`}
            isActive={isActive}
            onClick={(event) => {
                event.preventDefault();
                onSelect(section.id);
            }}
        >
            {section.number} {section.title}
        </SidebarMenuSubButton>
    );
}

// the sidebar for the content pages of one group, in the active locale.
export function ContentSidebar({ pages: sources, current }: { pages: ContentSource[]; current: string }) {
    const pages = useContentPages(sources);

    return <PageSidebar pages={pages} current={current} />;
}

// every page of the current group as a row, the one being read sorted to the top and opened into its numbered sections and their subsections, rows gliding to their new spots on a page switch; the section or subsection in view carries the active highlight (the first one until the sections are on the page), sticky under the 56px header on the surface-0 column.
export function PageSidebar({ pages, current }: { pages: ContentPage[]; current: string }) {
    const { setOpenMobile } = useSidebar();
    const ordered = useMemo(
        () => [...pages].sort((a, b) => Number(b.slug === current) - Number(a.slug === current)),
        [pages, current]
    );
    const ids = useMemo(
        () => ordered[0].sections.flatMap((section) => [section.id, ...section.sections.map((sub) => sub.id)]),
        [ordered]
    );
    const { active: inView, scrollToSection } = useSectionNav(ids);
    const active = inView ?? ids[0];
    const select = useCallback((id: string) => {
        setOpenMobile(false);
        scrollToSection(id);
    }, [setOpenMobile, scrollToSection]);
    const menuRef = useRef<HTMLUListElement>(null);
    useReorderGlide(menuRef, current);

    return (
        <Sidebar className="top-14 h-[calc(100svh-3.5rem)] bg-surface-0">
            <SidebarContent>
                <SidebarGroup className="pt-12">
                    <SidebarMenu ref={menuRef}>
                        {ordered.map((page) => {
                            const isCurrent = page.slug === current;

                            return (
                                <SidebarMenuItem key={page.slug} data-glide={page.slug}>
                                    <SidebarMenuButton
                                        render={<Link href={`/${page.slug}`} />}
                                        onClick={() => setOpenMobile(false)}
                                    >
                                        {page.title}
                                    </SidebarMenuButton>

                                    <SidebarMenuSub open={isCurrent}>
                                        {page.sections.map((section) => (
                                            <SidebarMenuSubItem key={section.id}>
                                                <SectionRow section={section} isActive={isCurrent && section.id === active} onSelect={select} />

                                                {section.sections.length > 0 && (
                                                    <SidebarMenuSub>
                                                        {section.sections.map((sub) => (
                                                            <SidebarMenuSubItem key={sub.id}>
                                                                <SectionRow section={sub} isActive={isCurrent && sub.id === active} onSelect={select} />
                                                            </SidebarMenuSubItem>
                                                        ))}
                                                    </SidebarMenuSub>
                                                )}
                                            </SidebarMenuSubItem>
                                        ))}
                                    </SidebarMenuSub>
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </SidebarGroup>
            </SidebarContent>
        </Sidebar>
    );
}
