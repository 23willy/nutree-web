"use client";

import React, { useEffect, useRef, useState, KeyboardEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, Trash2, CornerDownLeft } from "lucide-react";
import Link from "next/link";

import { useNutritionChat, ChatMessage } from "@/core/llm/hooks/useNutritionChat";
import { cn } from "@/lib/utils";
import GradientText from "@/components/ui/GradientText";
import ShinyText from "@/components/ui/ShinyText";


// TODO: clean up this shit
// ─── Constants ────────────────────────────────────────────────────────────────

const SUGGESTIONS = [
    "Breakfast ideas",
    "High-protein snacks",
    "Daily water intake",
    "Iron-rich foods",
    "Low-cal dinners",
    "Weight loss tips",
];

// ─── Leaf SVG mark ────────────────────────────────────────────────────────────

function LeafMark({ className }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 24 24"
            className={cn("text-foreground/60", className)}
            fill="none"
            stroke="currentColor"
            strokeWidth={1.5}
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
            <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
        </svg>
    );
}

// ─── Markdown ─────────────────────────────────────────────────────────────────

function parseMarkdown(text: string): React.ReactNode[] {
    return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**")) {
            return <strong key={i}>{part.slice(2, -2)}</strong>;
        }
        return part.split("\n").map((line, j, arr) => (
            <React.Fragment key={`${i}-${j}`}>
                {line}
                {j < arr.length - 1 && <br />}
            </React.Fragment>
        ));
    });
}

// ─── Typing dots ──────────────────────────────────────────────────────────────

function TypingDots() {
    return (
        <div className="flex gap-1.5 items-center py-1">
            {[0, 1, 2].map((i) => (
                <motion.div
                    key={i}
                    animate={{ opacity: [0.25, 1, 0.25] }}
                    transition={{
                        repeat: Infinity,
                        duration: 1.2,
                        delay: i * 0.2,
                        ease: "easeInOut",
                    }}
                    className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50"
                />
            ))}
        </div>
    );
}

// ─── Message ──────────────────────────────────────────────────────────────────

function Message({ message }: { message: ChatMessage }) {
    const isUser = message.role === "user";

    if (isUser) {
        return (
            <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="flex justify-end"
            >
                <div className="max-w-[72%] px-4 py-2.5 rounded-2xl rounded-br-md bg-muted/60 border border-border/40 text-sm leading-relaxed text-foreground">
                    {parseMarkdown(message.content)}
                </div>
            </motion.div>
        );
    }

    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="flex flex-col gap-1.5"
        >
            <ShinyText
                text="Nutri"
                speed={5}
                color="var(--green-500)"
                shineColor="var(--green-200)"
                className="text-xs font-semibold tracking-wide"
            />
            <p className="text-sm leading-relaxed text-foreground/85 max-w-[85%]">
                {parseMarkdown(message.content)}
            </p>
        </motion.div>
    );
}

// ─── Input ────────────────────────────────────────────────────────────────────

function ChatInput({
    onSend,
    disabled,
}: {
    onSend: (text: string) => void;
    disabled: boolean;
}) {
    const [value, setValue] = useState("");
    const [focused, setFocused] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const handleSend = () => {
        if (!value.trim() || disabled) return;
        onSend(value.trim());
        setValue("");
        if (textareaRef.current) textareaRef.current.style.height = "auto";
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const el = e.target;
        el.style.height = "auto";
        el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
        setValue(el.value);
    };

    const hasText = value.trim().length > 0;

    return (
        <motion.div
            animate={{
                borderColor: focused
                    ? "rgba(64, 145, 108, 0.4)"
                    : "color-mix(in oklab, var(--border) 60%, transparent)",
            }}
            transition={{ duration: 0.18 }}
            className="flex items-end gap-3 px-4 py-3 rounded-2xl bg-muted/30 border"
        >
            <LeafMark className="w-4 h-4 shrink-0 mb-0.5 opacity-30" />

            <textarea
                ref={textareaRef}
                rows={1}
                value={value}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                disabled={disabled}
                placeholder="Ask about food, meals, nutrients…"
                className="flex-1 resize-none bg-transparent text-sm placeholder:text-muted-foreground/40 outline-none leading-relaxed py-0 max-h-[120px] disabled:opacity-50"
            />

            <AnimatePresence>
                {hasText && (
                    <motion.button
                        key="send"
                        initial={{ opacity: 0, scale: 0.6 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.6 }}
                        transition={{ type: "spring", stiffness: 420, damping: 26 }}
                        whileTap={{ scale: 0.88 }}
                        onClick={handleSend}
                        disabled={disabled}
                        aria-label="Send"
                        className="shrink-0 mb-0.5 w-7 h-7 rounded-xl flex items-center justify-center disabled:opacity-40"
                        style={{
                            background: "linear-gradient(135deg, var(--green-500), var(--green-600))",
                        }}
                    >
                        <CornerDownLeft className="w-3.5 h-3.5 text-white" strokeWidth={2.5} />
                    </motion.button>
                )}
            </AnimatePresence>
        </motion.div>
    );
}

// ─── Suggestion chip ──────────────────────────────────────────────────────────

function Chip({
    label,
    onClick,
    delay,
}: {
    label: string;
    onClick: () => void;
    delay: number;
}) {
    return (
        <motion.button
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay, type: "spring", stiffness: 300, damping: 24 }}
            whileHover={{ scale: 1.04, y: -1 }}
            whileTap={{ scale: 0.96 }}
            onClick={onClick}
            className="px-3.5 py-1.5 rounded-full text-xs border border-border/50 bg-muted/30 text-muted-foreground hover:text-foreground hover:border-border transition-colors duration-150 cursor-pointer whitespace-nowrap"
        >
            {label}
        </motion.button>
    );
}

// ─── Hero (empty) state ───────────────────────────────────────────────────────

function HeroState({ onSend }: { onSend: (text: string) => void }) {
    return (
        <motion.div
            key="hero"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col items-center justify-center flex-1 gap-6 px-6 pb-10"
        >
            {/* Heading */}
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.06 }}
                className="text-center flex flex-col items-center gap-1.5"
            >
                <h1 className="text-[1.75rem] sm:text-3xl font-semibold tracking-tight leading-tight">
                    How Can I Help with
                </h1>
                <GradientText
                    className="text-[1.75rem] sm:text-3xl font-semibold tracking-tight"
                    colors={["#f3f3f3", "#16DB65", "#16DB65", "#00ffc4"]}
                    animationSpeed={4}
                    pauseOnHover={false}
                >
                    Nutrition?
                </GradientText>
                <p className="text-sm text-muted-foreground/50 mt-1">
                    I&apos;m available 24/7 for you — ask me anything.
                </p>
            </motion.div>

            {/* Chips above input */}
            <div className="flex flex-wrap justify-center gap-2 max-w-[520px]">
                {SUGGESTIONS.map((s, i) => (
                    <Chip
                        key={s}
                        label={s}
                        onClick={() => onSend(s)}
                        delay={0.1 + i * 0.05}
                    />
                ))}
            </div>

            {/* Input */}
            <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.14 }}
                className="w-full max-w-[520px]"
            >
                <ChatInput onSend={onSend} disabled={false} />
            </motion.div>

            {/* Footer */}
            <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.55 }}
                className="text-[11px] text-muted-foreground/25 tracking-wide"
            >
                Powered by Google Gemini · nutree.life
            </motion.p>
        </motion.div>
    );
}

// ─── No API key ───────────────────────────────────────────────────────────────

function NoApiKeyState() {
    return (
        <motion.div
            key="no-key"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center flex-1 gap-5 px-6 text-center"
        >
            <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08 }}
                className="space-y-1.5"
            >
                <p className="text-xs text-muted-foreground/50">No API key found</p>
                <h2 className="text-lg font-semibold">Connect Nutri to Gemini</h2>
                <p className="text-sm text-muted-foreground/60 max-w-xs">
                    Add a Google Gemini API key in Settings to start chatting.
                </p>
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.14 }}
            >
                <Link
                    href="/settings"
                    className="text-sm px-5 py-2 rounded-xl border border-border/60 bg-muted/30 hover:bg-muted/60 transition-colors duration-150"
                >
                    Open Settings
                </Link>
            </motion.div>
        </motion.div>
    );
}

// ─── Main view ────────────────────────────────────────────────────────────────

export function ChatView() {
    const { messages, isLoading, error, sendMessage, clearChat, hasApiKey } =
        useNutritionChat();
    const scrollRef = useRef<HTMLDivElement>(null);
    const bottomRef = useRef<HTMLDivElement>(null);
    const [mounted, setMounted] = useState(false);

    useEffect(() => { setMounted(true); }, []);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isLoading]);

    const hasMessages = messages.length > 0;

    return (
        <div className="flex flex-col h-screen bg-background overflow-hidden">

            {/* ── Minimal top bar — only in chat mode ─────────── */}
            <AnimatePresence>
                {hasMessages && (
                    <motion.header
                        key="chat-header"
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ type: "spring", stiffness: 320, damping: 28 }}
                        className="shrink-0 flex items-center justify-between px-5 py-3.5 border-b border-border/40"
                    >
                        <div className="flex items-center gap-3">
                            <Link
                                href="/dashboard"
                                aria-label="Back"
                                className="text-muted-foreground/50 hover:text-foreground transition-colors"
                            >
                                <ArrowLeft className="w-4 h-4" />
                            </Link>
                            <ShinyText
                                text="Nutri"
                                speed={5}
                                color="var(--green-500)"
                                shineColor="var(--green-200)"
                                className="text-sm font-semibold"
                            />
                        </div>

                        <motion.button
                            whileHover={{ opacity: 0.7 }}
                            onClick={clearChat}
                            aria-label="Clear chat"
                            className="text-muted-foreground/35 hover:text-muted-foreground transition-colors"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                        </motion.button>
                    </motion.header>
                )}
            </AnimatePresence>

            {/* ── Content ──────────────────────────────────────── */}
            <AnimatePresence mode="wait">
                {!hasMessages ? (
                    mounted && !hasApiKey ? (
                        <NoApiKeyState key="no-key" />
                    ) : (
                        <HeroState key="hero" onSend={sendMessage} />
                    )
                ) : (
                    <motion.div
                        key="chat"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex flex-col flex-1 overflow-hidden"
                    >
                        {/* Messages */}
                        <div
                            ref={scrollRef}
                            className="flex-1 overflow-y-auto px-5 py-8"
                            style={{ scrollbarWidth: "thin" }}
                        >
                            <div className="flex flex-col gap-7 max-w-[620px] mx-auto">
                                <AnimatePresence initial={false}>
                                    {messages.map((msg) => (
                                        <Message key={msg.id} message={msg} />
                                    ))}

                                    {isLoading && (
                                        <motion.div
                                            key="typing"
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            className="flex flex-col gap-1.5"
                                        >
                                            <ShinyText
                                                text="Nutri"
                                                speed={5}
                                                color="var(--green-500)"
                                                shineColor="var(--green-200)"
                                                className="text-xs font-semibold tracking-wide"
                                            />
                                            <TypingDots />
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                                <div ref={bottomRef} />
                            </div>
                        </div>

                        {/* Error */}
                        <AnimatePresence>
                            {error && (
                                <motion.p
                                    key="err"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="mx-5 mb-1 text-xs text-destructive/70 text-center"
                                >
                                    {error}
                                </motion.p>
                            )}
                        </AnimatePresence>

                        {/* Input */}
                        <div className="shrink-0 px-5 pb-6 pt-2 max-w-[620px] mx-auto w-full">
                            <ChatInput onSend={sendMessage} disabled={isLoading} />
                            <p className="text-center text-[10px] text-muted-foreground/25 mt-2.5">
                                Powered by Google Gemini · nutree.life
                            </p>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}