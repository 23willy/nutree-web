"use client";

import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { type LLMProvider } from "@/features/llm/types/providers";
import { findProvider } from "@/features/llm/llmClient";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { fontWeights } from "@/lib/font-weight";

function linkify(line: string) {
    return line.split(/(https?:\/\/[^\s]+)/g).map((part, pi) =>
        /^https?:\/\//.test(part) ? (
            <a key={pi} href={part} target="_blank" rel="noopener noreferrer"
               className="underline underline-offset-2 hover:text-foreground/80 transition-colors">
                {part.replace(/^https?:\/\//, "")}
            </a>
        ) : part
    );
}

function AnswerText({ text }: { text: string }) {
    return (
        <p className="text-sm leading-relaxed text-foreground/60">
            {text.split("\n").map((line, li) => (
                <span key={li}>
                    {li > 0 && <br />}
                    {linkify(line)}
                </span>
            ))}
        </p>
    );
}

// one tab per provider, also used by the API key step in onboarding
export function ProviderPill({ providerIds, active, onChange, className }: {
    providerIds: LLMProvider[];
    active: LLMProvider | undefined;
    onChange: (id: LLMProvider) => void;
    className?: string;
}) {
    const pillId = useId();
    const { translations } = useTranslation("settings");

    return (
        <div
            role="tablist"
            aria-label={translations.apiKeys?.provider?.label}
            className={cn("inline-flex gap-1 rounded-full border border-border p-1", className)}
        >
            {providerIds.map((id) => {
                const isActive = active === id;
                return (
                    <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => onChange(id)}
                        className={cn(
                            "relative rounded-full px-3 py-1 text-xs transition-[background-color] duration-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                            !isActive && "hover:bg-hover"
                        )}
                    >
                        {isActive && (
                            <motion.span
                                layoutId={pillId + "-active"}
                                className="absolute inset-0 rounded-full bg-active"
                                transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
                            ></motion.span>
                        )}
                        <span className={cn(
                            "relative z-10 inline-grid transition-colors duration-80",
                            isActive ? "text-foreground" : "text-muted-foreground"
                        )}>
                            <span
                                className="col-start-1 row-start-1 transition-[font-variation-settings] duration-80"
                                style={{ fontVariationSettings: isActive ? fontWeights.semibold : fontWeights.normal }}
                            >
                                {findProvider(id)?.label}
                            </span>
                            <span aria-hidden="true" className="invisible col-start-1 row-start-1" style={{ fontVariationSettings: fontWeights.semibold }}>
                                {findProvider(id)?.label}
                            </span>
                        </span>
                    </button>
                );
            })}
        </div>
    );
}

function ApiKeyProviderAnswer({ intro, providers }: { intro: string; providers: Partial<Record<LLMProvider, { steps: string[] }>> }) {
    const providerIds = (Object.keys(providers) as LLMProvider[]).filter((id) => providers[id]);
    const [activeProvider, setActiveProvider] = useState<LLMProvider | undefined>(providerIds[0]);

    const activeSteps = activeProvider ? providers[activeProvider]?.steps ?? [] : [];

    return (
        <div>
            <p className="mb-3 text-sm leading-relaxed text-foreground/60">{intro}</p>

            {providerIds.length > 1 && (
                <ProviderPill className="mb-3" providerIds={providerIds} active={activeProvider} onChange={setActiveProvider} />
            )}

            <AnimatePresence mode="wait">
                <motion.ol
                    key={activeProvider}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                    className="list-decimal space-y-1 pl-4 text-sm leading-relaxed text-foreground/60"
                >
                    {activeSteps.map((step, si) => (
                        <li key={si}>{linkify(step)}</li>
                    ))}
                </motion.ol>
            </AnimatePresence>
        </div>
    );
}

export interface FAQItem {
    id: string;
    question: string;
    answer: string;
    providers?: Partial<Record<LLMProvider, { steps: string[] }>>;
}

export interface FAQCategory {
    id: string;
    label: string;
    items: FAQItem[];
}

export interface FAQData {
    title: string;
    subtitle: string;
    categories: FAQCategory[];
    footer?: {
        label: string;
        ctaLabel: string;
        ctaHref: string;
    };
}

interface FAQSectionProps {
    data: FAQData;
    initialCategory?: string;
    initialItem?: string;
}

// Locks the answer panel to the tallest height each category has reached so opening or closing an item
// can't move the CTA or footer below it; the remembered heights reset on viewport resize, where text rewraps.
function usePanelMinHeight(activeCategoryId: string) {
    const panelRef = useRef<HTMLDivElement>(null);
    const maxByCategory = useRef<Record<string, number>>({});
    const [minHeight, setMinHeight] = useState(0);

    useEffect(() => {
        setMinHeight(maxByCategory.current[activeCategoryId] ?? 0);
    }, [activeCategoryId]);

    useEffect(() => {
        const panel = panelRef.current;
        if (!panel) return;

        const observer = new ResizeObserver(([entry]) => {
            const height = entry.contentRect.height;
            if (height > (maxByCategory.current[activeCategoryId] ?? 0)) {
                maxByCategory.current[activeCategoryId] = height;
                setMinHeight(height);
            }
        });
        observer.observe(panel);
        return () => observer.disconnect();
    }, [activeCategoryId]);

    useEffect(() => {
        const handleResize = () => {
            maxByCategory.current = {};
            setMinHeight(0);
        };
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    return { panelRef, minHeight };
}

export function FAQSection({ data, initialCategory, initialItem }: FAQSectionProps) {
    const resolvedCategory = data.categories.find((c) => c.id === initialCategory)?.id ?? data.categories[0]?.id ?? "";
    const [activeCategoryId, setActiveCategoryId] = useState(resolvedCategory);

    const resolvedOpenIndex = (() => {
        if (!initialItem) return 0;
        const cat = data.categories.find((c) => c.id === resolvedCategory);
        const idx = cat?.items.findIndex((i) => i.id === initialItem) ?? -1;
        return idx >= 0 ? idx : 0;
    })();
    const [openIndex, setOpenIndex] = useState<number | null>(resolvedOpenIndex);
    const baseId = useId();
    const pillId = useId();
    const { panelRef, minHeight } = usePanelMinHeight(activeCategoryId);

    const activeCategory = data.categories.find((c) => c.id === activeCategoryId) ?? data.categories[0];

    const handleCategoryChange = (id: string) => {
        setActiveCategoryId(id);
        setOpenIndex(0);
    };

    return (
        <div className="w-full">

            {/* Section A — header */}
            <section className="relative flex flex-col items-center justify-center px-6 md:px-12 pt-14 pb-14 overflow-hidden">
                <motion.div
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    className="relative z-10 text-center max-w-3xl"
                >
                    <h1 className="mb-2 text-3xl font-semibold tracking-tight text-foreground/90">
                        {data.title}
                    </h1>
                    <p className="text-sm text-foreground/40">
                        {data.subtitle}
                    </p>
                </motion.div>
            </section>

            {/* Divider — A/B boundary */}
            <div className="border-t border-border/40" />

            {/* Pill — centered on the divider via -mt-5 (half of ~40px pill height) */}
            <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.15 }}
                className="relative z-20 flex justify-center -mt-5"
            >
                        <div
                            role="tablist"
                            aria-label={data.title}
                            className="inline-flex gap-1 rounded-full border border-border/60 bg-background shadow-sm p-1"
                        >
                            {data.categories.map((category) => {
                                const isActive = activeCategoryId === category.id;
                                return (
                                    <button
                                        key={category.id}
                                        role="tab"
                                        aria-selected={isActive}
                                        aria-controls={`${pillId}-panel-${category.id}`}
                                        id={`${pillId}-tab-${category.id}`}
                                        onClick={() => handleCategoryChange(category.id)}
                                        className="relative rounded-full px-4 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                                    >
                                        {isActive && (
                                            <motion.span
                                                layoutId={`${pillId}-active`}
                                                className="absolute inset-0 rounded-full bg-background shadow-sm"
                                                transition={{ type: "spring", bounce: 0.2, duration: 0.4 }}
                                            />
                                        )}
                                        <span className={cn(
                                            "relative z-10 transition-colors duration-300",
                                            isActive ? "text-foreground" : "text-foreground/35"
                                        )}>
                                            {category.label}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
            </motion.div>

            {/* Section B — content, pt-5 accounts for pill's bottom half */}
            <section className="px-6 md:px-12 pt-5 pb-16">
                <div className="mx-auto max-w-4xl">

                    {/* Items panel */}
                    <div
                        ref={panelRef}
                        role="tabpanel"
                        id={`${pillId}-panel-${activeCategoryId}`}
                        aria-labelledby={`${pillId}-tab-${activeCategoryId}`}
                        style={{ minHeight }}
                    >
                        <AnimatePresence mode="wait">
                            <motion.div
                                key={activeCategoryId}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.2 }}
                                className="space-y-3"
                            >
                                {activeCategory?.items.map((item, index) => {
                                    const questionId = `${baseId}-${activeCategoryId}-q-${index}`;
                                    const answerId = `${baseId}-${activeCategoryId}-a-${index}`;
                                    const isOpen = openIndex === index;

                                    return (
                                        <div
                                            key={item.id}
                                            className={cn(
                                                "overflow-hidden rounded-xl border bg-foreground/2 backdrop-blur-sm transition-colors duration-200",
                                                isOpen ? "border-border/80" : "border-border/50 hover:border-border/70"
                                            )}
                                        >
                                            <button
                                                type="button"
                                                onClick={() => setOpenIndex(isOpen ? null : index)}
                                                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                                                aria-expanded={isOpen}
                                                aria-controls={answerId}
                                                id={questionId}
                                            >
                                                <span className={cn(
                                                    "text-sm transition-colors duration-200",
                                                    isOpen ? "font-semibold text-foreground/90" : "font-medium text-foreground/75"
                                                )}>{item.question}</span>
                                                <motion.div
                                                    animate={{ rotate: isOpen ? 180 : 0 }}
                                                    transition={{ type: "spring", stiffness: 260, damping: 22 }}
                                                    aria-hidden="true"
                                                    className="shrink-0"
                                                >
                                                    <ChevronDown className={cn(
                                                        "h-4 w-4 transition-colors duration-200",
                                                        isOpen ? "text-foreground/60" : "text-foreground/30"
                                                    )} />
                                                </motion.div>
                                            </button>

                                            <AnimatePresence initial={false}>
                                                {isOpen && (
                                                    <motion.div
                                                        initial={{ height: 0 }}
                                                        animate={{ height: "auto" }}
                                                        exit={{ height: 0 }}
                                                        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                                                        style={{ overflow: "hidden" }}
                                                        role="region"
                                                        id={answerId}
                                                        aria-labelledby={questionId}
                                                    >
                                                        <motion.div
                                                            initial={{ opacity: 0 }}
                                                            animate={{ opacity: 1 }}
                                                            exit={{ opacity: 0 }}
                                                            transition={{ duration: 0.2, ease: "easeOut", delay: 0.06 }}
                                                        >
                                                            <div className="px-5 pb-4">
                                                                {item.providers
                                                                    ? <ApiKeyProviderAnswer intro={item.answer} providers={item.providers} />
                                                                    : <AnswerText text={item.answer} />}
                                                            </div>
                                                        </motion.div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    );
                                })}
                            </motion.div>
                        </AnimatePresence>
                    </div>

                    {/* Footer CTA */}
                    {data.footer && (
                        <div className="mt-12 text-center">
                            <p className="text-sm text-foreground/40">
                                {data.footer.label}{" "}
                                <a
                                    href={data.footer.ctaHref}
                                    className="font-medium text-foreground/70 underline-offset-4 hover:text-foreground/90 hover:underline transition-colors"
                                >
                                    {data.footer.ctaLabel}
                                </a>
                            </p>
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}
