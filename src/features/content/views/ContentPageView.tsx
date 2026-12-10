"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, type Ref } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { rehypeContentGrid } from "@/features/content/rehypeContentGrid";
import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { spring } from "@/lib/springs";
import { cn } from "@/lib/utils";
import { useContentPages, type ContentSection as ContentSectionData, type ContentSource } from "@/features/content/content";
import { NextPageRunway, RUNWAY_BAR_HEIGHT } from "@/features/content/components/NextPageRunway";
import { SimpleFooter } from "@/components/nav/Footer";

const markdownComponents: Components = {
    a: ({ href, children }) => {
        const external = href?.startsWith("http");
        return (
            <a href={href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>
                {children}
            </a>
        );
    }
};

const SECTION_SCROLL_MARGIN = 80;

const remarkPlugins = [remarkGfm];
const rehypePlugins = [rehypeContentGrid];

function Markdown({ children }: { children: string }) {
    return (
        <ReactMarkdown remarkPlugins={remarkPlugins} rehypePlugins={rehypePlugins} components={markdownComponents}>
            {children}
        </ReactMarkdown>
    );
}

function ContentSection({ section, className, ref }: { section: ContentSectionData; className?: string; ref?: Ref<HTMLElement> }) {
    return (
        <section ref={ref} id={section.id} className={cn("@container scroll-mt-20", className)}>
            <h2>{section.number} {section.title}</h2>
            {section.body && <Markdown>{section.body}</Markdown>}

            {section.sections.map((sub) => (
                <section key={sub.id} id={sub.id} className="mt-[var(--typeset-space-subsection)] scroll-mt-20">
                    <h3>{sub.number} {sub.title}</h3>
                    {sub.body && <Markdown>{sub.body}</Markdown>}
                </section>
            ))}
        </section>
    );
}

export default function ContentPageView({ source, nextSource }: { source: ContentSource; nextSource?: ContentSource }) {
    const sources = useMemo(() => (nextSource ? [source, nextSource] : [source]), [source, nextSource]);
    const [page, next] = useContentPages(sources);
    const { isMobile, open } = useSidebar();
    const router = useRouter();
    const openNext = useCallback(() => {
        if (next) router.push(`/${next.slug}`, { scroll: false });
    }, [router, next]);
    const sections = page.sections.slice(0, -1);
    const last = page.sections[page.sections.length - 1];
    const lastRef = useRef<HTMLElement>(null);

    // page switch starts at the top, a #section link keeps its spot
    useLayoutEffect(() => {
        if (!window.location.hash) window.scrollTo(0, 0);
    }, []);

    // keeps the last section in place while the runway fills
    useEffect(() => {
        const el = lastRef.current;
        if (!el || !next) return;

        const place = () => {
            el.style.top = `${Math.min(SECTION_SCROLL_MARGIN, window.innerHeight - RUNWAY_BAR_HEIGHT - el.offsetHeight)}px`;
        };

        place();
        const observer = new ResizeObserver(place);
        observer.observe(el);
        window.addEventListener("resize", place);

        return () => {
            observer.disconnect();
            window.removeEventListener("resize", place);
        };
    }, [next]);

    return (
        <motion.article
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={spring.moderate}
            className={cn("typeset content-article w-full px-4 pt-8 md:px-10 md:pt-12 [&_p]:whitespace-pre-line", !next && "pb-8 md:pb-12")}
        >
            <div className="max-w-[65ch]">
                {(isMobile || !open) && <SidebarTrigger className="not-typeset -ml-2 mb-4" />}

                <h1>{page.title}</h1>
                {page.subtitle && <p>{page.subtitle}</p>}

                {sections.map((section) => (
                    <ContentSection key={section.id} section={section} className="mt-[var(--typeset-space-section)]" />
                ))}
            </div>

            <div className="relative">
                <ContentSection
                    ref={lastRef}
                    section={last}
                    className={cn(
                        "mt-[var(--typeset-space-section)] max-w-[65ch]",
                        next ? "sticky min-h-[calc(100svh-8rem)]" : "min-h-[calc(100svh-5rem)]"
                    )}
                />
                {next && <NextPageRunway href={`/${next.slug}`} title={next.title} onComplete={openNext} />}
            </div>

            {!next && <SimpleFooter className="mt-16" />}
        </motion.article>
    );
}
