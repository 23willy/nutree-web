"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";
import GradientText from "@/components/effects/GradientText";
import { RecipeSuggestionCards } from "@/core/llm/components/RecipeSuggestionCards";
import type { ChatMessage } from "@/core/llm/hooks/useNutritionChat";
import { useTranslation } from "@/core/settings/hooks/useTranslation";

// Module-level so react-markdown keeps stable component identities across renders
// (this was inline before — rebuilt on every render while responses stream in)
const MARKDOWN_COMPONENTS: Components = {
    h1: ({ children }) => <h1 className="text-base font-bold text-foreground/90 mt-3 mb-1 first:mt-0">{children}</h1>,
    h2: ({ children }) => <h2 className="text-base font-bold text-foreground/90 mt-3 mb-1 first:mt-0">{children}</h2>,
    h3: ({ children }) => <h3 className="text-sm font-semibold text-foreground/85 mt-2.5 mb-0.5 first:mt-0">{children}</h3>,
    h4: ({ children }) => <h4 className="text-sm font-semibold text-foreground/80 mt-2 mb-0.5 first:mt-0">{children}</h4>,
    p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
    strong: ({ children }) => <strong className="font-semibold text-foreground/95">{children}</strong>,
    em: ({ children }) => <em className="italic text-foreground/80">{children}</em>,
    ul: ({ children }) => <ul className="my-1.5 space-y-0.5 pl-0">{children}</ul>,
    ol: ({ children }) => <ol className="my-1.5 space-y-0.5 pl-0 list-none" style={{ counterReset: "item" }}>{children}</ol>,
    li: ({ children, ...props }) => {
        const isOrdered = (props as { ordered?: boolean }).ordered;
        return (
            <li className="flex items-start gap-2">
                <span className="mt-1 shrink-0 text-green-400/70 text-xs">{isOrdered ? "›" : "–"}</span>
                <span>{children}</span>
            </li>
        );
    },
    code: ({ children, className }) => {
        const isBlock = className?.includes("language-");
        return isBlock ? (
            <code className="block bg-foreground/5 border border-foreground/10 rounded-lg px-3 py-2 my-2 text-xs font-mono text-green-600 dark:text-green-300/90 whitespace-pre overflow-x-auto">{children}</code>
        ) : (
            <code className="bg-foreground/[0.07] border border-foreground/10 rounded px-1.5 py-0.5 text-xs font-mono text-green-600 dark:text-green-300/90">{children}</code>
        );
    },
    pre: ({ children }) => <>{children}</>,
    blockquote: ({ children }) => <blockquote className="border-l-2 border-green-500/40 pl-3 my-2 text-foreground/60 italic">{children}</blockquote>,
    hr: () => <hr className="my-3 border-foreground/10" />,
    a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer" className="text-green-600 dark:text-green-400/80 hover:text-green-500 dark:hover:text-green-300 underline underline-offset-2">{children}</a>,
    table: ({ children }) => <div className="overflow-x-auto my-2"><table className="text-xs border-collapse w-full">{children}</table></div>,
    th: ({ children }) => <th className="border border-foreground/15 px-2 py-1 text-left font-semibold text-foreground/85 bg-foreground/4">{children}</th>,
    td: ({ children }) => <td className="border border-foreground/10 px-2 py-1 text-foreground/70">{children}</td>,
};

export function ChatMessages({
    messages,
    isTyping,
    isExporting,
    onSuggestionSelect,
}: {
    messages: ChatMessage[];
    isTyping: boolean;
    isExporting: boolean;
    onSuggestionSelect: (name: string) => void;
}) {
    const bottomRef = useRef<HTMLDivElement>(null);
    const { t } = useTranslation("chat");

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isTyping]);

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex-1 overflow-y-auto relative z-10 px-6 py-6"
            style={{ scrollbarWidth: "thin" }}
        >
            <div className="max-w-2xl mx-auto flex flex-col gap-5">
                <AnimatePresence initial={false}>
                    {messages.map((msg) => (
                        <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, y: msg.role === "user" ? 6 : 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={
                                msg.role === "user"
                                    ? { type: "spring", stiffness: 380, damping: 30 }
                                    : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }
                            }
                            className={cn(
                                "flex",
                                msg.role === "user" ? "justify-end" : "flex-col gap-1"
                            )}
                        >
                            {(msg.role === "assistant" || msg.role === "suggestions") && (
                                <GradientText
                                    colors={["#4ade80", "#34d399", "#4ade80"]}
                                    animationSpeed={4}
                                    pauseOnHover={false}
                                    className="text-xs font-semibold tracking-wide"
                                >
                                    {t("chat.botName")}
                                </GradientText>
                            )}
                            {msg.role === "error" ? (
                                <div className="flex items-start gap-2.5 max-w-[85%]">
                                    <div className="shrink-0 mt-0.5 w-5 h-5 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center">
                                        <span className="text-[10px] text-red-400 font-bold">!</span>
                                    </div>
                                    <div className="flex flex-col gap-0.5">
                                        <span className="text-[10px] font-semibold text-red-400/80 uppercase tracking-wider">Error</span>
                                        <p className="text-sm leading-relaxed text-red-500/80 dark:text-red-200/70 whitespace-pre-wrap">
                                            {msg.content.replace(/\*\*([^*]+)\*\*/g, "$1")}
                                        </p>
                                    </div>
                                </div>
                            ) : msg.role === "user" ? (
                                <div className="max-w-[72%] px-4 py-2.5 rounded-2xl rounded-br-sm backdrop-blur-sm bg-foreground/6 border border-foreground/8 text-foreground/90 text-sm leading-relaxed">
                                    {msg.content}
                                </div>
                            ) : msg.role === "suggestions" ? (
                                <RecipeSuggestionCards
                                    suggestions={msg.suggestions ?? []}
                                    onSelect={onSuggestionSelect}
                                />
                            ) : (
                                <motion.div
                                    className="text-foreground/80 max-w-[85%] text-sm leading-relaxed prose-chat"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ duration: 0.3, delay: 0.1 }}
                                >
                                    <ReactMarkdown
                                        remarkPlugins={[remarkGfm]}
                                        components={MARKDOWN_COMPONENTS}
                                    >
                                        {msg.content}
                                    </ReactMarkdown>
                                </motion.div>
                            )}
                        </motion.div>
                    ))}

                    {isTyping && (
                        <motion.div
                            key="typing"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            transition={{ type: "spring", stiffness: 380, damping: 30 }}
                            className="flex flex-col gap-1 self-start"
                        >
                            <GradientText
                                colors={["#4ade80", "#34d399", "#4ade80"]}
                                animationSpeed={4}
                                pauseOnHover={false}
                                className="text-sm font-semibold tracking-wide"
                            >
                                {isExporting ? t("chat.exporting") : t("chat.thinking")}
                            </GradientText>
                            <TypingDots />
                        </motion.div>
                    )}
                </AnimatePresence>
                <div ref={bottomRef} />
            </div>
        </motion.div>
    );
}

function TypingDots() {
    const containerRef = useRef<HTMLDivElement>(null);
    const [travelX, setTravelX] = useState(28);

    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const update = () => setTravelX(el.offsetWidth);
        update();
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    return (
        <div ref={containerRef} className="w-full h-0.5 rounded-full bg-foreground/10 overflow-hidden">
            <motion.div
                className="h-full w-7 rounded-full"
                style={{
                    background: "linear-gradient(90deg, transparent, #4ade80, #34d399, transparent)",
                }}
                animate={{ x: [-28, travelX] }}
                transition={{
                    duration: 1.6,
                    repeat: Infinity,
                    repeatType: "mirror",
                    ease: "easeInOut",
                }}
            />
        </div>
    );
}