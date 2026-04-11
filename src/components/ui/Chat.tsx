"use client";

import { useEffect, useRef, useCallback, useTransition } from "react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import {
    Bot,
    Settings,
    SendIcon,
    XIcon,
    LoaderIcon,
    Sparkles,
    Command,
    Coffee,
    Flame,
    Apple,
    Check,
    Clock,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import * as React from "react"
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useNutritionChat } from "@/core/llm/hooks/useNutritionChat";
import GradientText from "@/components/ui/GradientText";
import ShinyText from "@/components/ui/ShinyText";
import { useAPIKeyStore } from "@/core/llm/stores/APIKeyStore";
import { useSettingsStore } from "@/settings/stores/SettingsStore";
import { GEMINI_MODELS } from "@/core/llm/providers/gemini";
import { SettingsView } from "@/settings/views/SettingsView";

interface UseAutoResizeTextareaProps {
    minHeight: number;
    maxHeight?: number;
}

function useAutoResizeTextarea({
                                   minHeight,
                                   maxHeight,
                               }: UseAutoResizeTextareaProps) {
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const adjustHeight = useCallback(
        (reset?: boolean) => {
            const textarea = textareaRef.current;
            if (!textarea) return;

            if (reset) {
                textarea.style.height = `${minHeight}px`;
                return;
            }

            textarea.style.height = `${minHeight}px`;
            const newHeight = Math.max(
                minHeight,
                Math.min(
                    textarea.scrollHeight,
                    maxHeight ?? Number.POSITIVE_INFINITY
                )
            );

            textarea.style.height = `${newHeight}px`;
        },
        [minHeight, maxHeight]
    );

    useEffect(() => {
        const textarea = textareaRef.current;
        if (textarea) {
            textarea.style.height = `${minHeight}px`;
        }
    }, [minHeight]);

    useEffect(() => {
        const handleResize = () => adjustHeight();
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, [adjustHeight]);

    return { textareaRef, adjustHeight };
}

interface CommandSuggestion {
    icon: React.ReactNode;
    label: string;
    description: string;
    prefix: string;
}

interface TextareaProps
    extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    containerClassName?: string;
    showRing?: boolean;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
    ({ className, containerClassName, showRing = true, ...props }, ref) => {
        const [isFocused, setIsFocused] = React.useState(false);

        return (
            <div className={cn(
                "relative",
                containerClassName
            )}>
        <textarea
            className={cn(
                "flex min-h-20 w-full rounded-md border border-input bg-background px-3 py-2 text-sm",
                "transition-all duration-200 ease-in-out",
                "placeholder:text-muted-foreground",
                "disabled:cursor-not-allowed disabled:opacity-50",
                showRing ? "focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0" : "",
                className
            )}
            ref={ref}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            {...props}
        />

                {showRing && isFocused && (
                    <motion.span
                        className="absolute inset-0 rounded-md pointer-events-none ring-2 ring-offset-0 ring-green-500/30"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                    />
                )}

                {props.onChange && (
                    <div
                        className="absolute bottom-2 right-2 opacity-0 w-2 h-2 bg-green-500 rounded-full"
                        style={{
                            animation: 'none',
                        }}
                        id="textarea-ripple"
                    />
                )}
            </div>
        )
    }
)
Textarea.displayName = "Textarea"

// ─── Model Picker ─────────────────────────────────────────────────────────────

function modelUnavailableCookie(modelId: string): boolean {
    if (typeof document === "undefined") return false;
    const key = "nutri_model_down_" + modelId.replace(/[^a-z0-9]/gi, "_");
    return document.cookie.split(";").some((c) => c.trim().startsWith(`${key}=`));
}

function ModelPicker({
    selectedModelId,
    onSelect,
}: {
    selectedModelId: string;
    onSelect: (modelId: string) => void;
}) {
    const getAPIKey = useAPIKeyStore((s) => s.getAPIKey);

    const availableModels = [
        ...(getAPIKey("googleGemini")
            ? GEMINI_MODELS.map((m) => ({ ...m, provider: "Google Gemini" }))
            : []),
    ];

    return (
        <div className="bg-black/95">
            {availableModels.length === 0 ? (
                <p className="px-3 py-2 text-xs text-white/40">No API keys configured — add one in Settings.</p>
            ) : (
                <div className="overflow-y-auto max-h-56 py-1 scrollbar-thin-dark">
                    {availableModels.map((model, index) => {
                        const unavailable = modelUnavailableCookie(model.id);
                        return (
                            <motion.div
                                key={model.id}
                                className={cn(
                                    "flex items-center justify-between gap-2 px-3 py-2 text-xs transition-colors",
                                    unavailable
                                        ? "opacity-40 cursor-not-allowed"
                                        : "cursor-pointer",
                                    !unavailable && selectedModelId === model.id
                                        ? "bg-white/10 text-white"
                                        : !unavailable
                                        ? "text-white/70 hover:bg-white/5"
                                        : "text-white/40"
                                )}
                                onClick={() => !unavailable && onSelect(model.id)}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: unavailable ? 0.4 : 1 }}
                                transition={{ delay: index * 0.03 }}
                            >
                                <div className="flex flex-col gap-0.5">
                                    <div className="flex items-center gap-1.5">
                                        <span className="font-medium">{model.label}</span>
                                        {model.recommended && (
                                            <span className="px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide rounded bg-green-500/15 text-green-400/90 border border-green-500/20 leading-none">
                                                Recommended
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-white/30">{model.provider}</span>
                                </div>
                                {unavailable ? (
                                    <div className="flex items-center gap-1 text-amber-400/70">
                                        <Clock className="w-3 h-3 shrink-0" />
                                        <span className="text-[10px]">24h</span>
                                    </div>
                                ) : selectedModelId === model.id ? (
                                    <Check className="w-3.5 h-3.5 text-green-400 shrink-0" />
                                ) : null}
                            </motion.div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export function AIChat() {
    const [value, setValue] = useState("");
    const [attachments, setAttachments] = useState<string[]>([]);
    const [, startTransition] = useTransition();
    const { sendMessage, isLoading: isTyping, messages, clearChat, selectedModel, setSelectedModel } = useNutritionChat() as ReturnType<typeof useNutritionChat>;
    const [activeSuggestion, setActiveSuggestion] = useState<number>(-1);
    const [showCommandPalette, setShowCommandPalette] = useState(false);
    const [showModelPicker, setShowModelPicker] = useState(false);
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
    const { textareaRef, adjustHeight } = useAutoResizeTextarea({
        minHeight: 60,
        maxHeight: 200,
    });
    const [inputFocused, setInputFocused] = useState(false);
    const commandPaletteRef = useRef<HTMLDivElement>(null);
    const modelPickerRef = useRef<HTMLDivElement>(null);
    const bottomRef = useRef<HTMLDivElement>(null);
    const setSettingsDialogOpened = useSettingsStore((s) => s.setSettingsDialogOpened);

    const commandSuggestions: CommandSuggestion[] = [
        {
            icon: <Coffee className="w-4 h-4" />,
            label: "Breakfast ideas",
            description: "Get healthy breakfast suggestions",
            prefix: "/breakfast"
        },
        {
            icon: <Flame className="w-4 h-4" />,
            label: "High-protein snacks",
            description: "Find protein-rich snack options",
            prefix: "/protein"
        },
        {
            icon: <Apple className="w-4 h-4" />,
            label: "Meal plan",
            description: "Get a personalized weekly meal plan",
            prefix: "/mealplan"
        },
        {
            icon: <Sparkles className="w-4 h-4" />,
            label: "Calorie count",
            description: "Track calories in your meal",
            prefix: "/calories"
        },
    ];

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isTyping]);

    useEffect(() => {
        if (value.startsWith('/') && !value.includes(' ')) {
            setShowCommandPalette(true);

            const matchingSuggestionIndex = commandSuggestions.findIndex(
                (cmd) => cmd.prefix.startsWith(value)
            );

            if (matchingSuggestionIndex >= 0) {
                setActiveSuggestion(matchingSuggestionIndex);
            } else {
                setActiveSuggestion(-1);
            }
        } else {
            setShowCommandPalette(false);
        }
    }, [value]);

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            setMousePosition({ x: e.clientX, y: e.clientY });
        };

        window.addEventListener('mousemove', handleMouseMove);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
        };
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            const target = event.target as Node;
            const commandButton = document.querySelector('[data-command-button]');
            const modelButton = document.querySelector('[data-model-button]');

            if (commandPaletteRef.current &&
                !commandPaletteRef.current.contains(target) &&
                !commandButton?.contains(target)) {
                setShowCommandPalette(false);
            }

            if (modelPickerRef.current &&
                !modelPickerRef.current.contains(target) &&
                !modelButton?.contains(target)) {
                setShowModelPicker(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (showCommandPalette) {
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveSuggestion(prev =>
                    prev < commandSuggestions.length - 1 ? prev + 1 : 0
                );
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveSuggestion(prev =>
                    prev > 0 ? prev - 1 : commandSuggestions.length - 1
                );
            } else if (e.key === 'Tab' || e.key === 'Enter') {
                e.preventDefault();
                if (activeSuggestion >= 0) {
                    const selectedCommand = commandSuggestions[activeSuggestion];
                    setValue(selectedCommand.prefix + ' ');
                    setShowCommandPalette(false);

                }
            } else if (e.key === 'Escape') {
                e.preventDefault();
                setShowCommandPalette(false);
            }
        } else if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (value.trim()) {
                handleSendMessage();
            }
        }
    };

    const handleSendMessage = () => {
        if (value.trim()) {
            startTransition(() => {
                sendMessage(value.trim());
                setValue("");
                adjustHeight(true);
            });
        }
    };

    const removeAttachment = (index: number) => {
        setAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const selectCommandSuggestion = (index: number) => {
        const selectedCommand = commandSuggestions[index];
        startTransition(() => {
            sendMessage(selectedCommand.label);
        });
        setShowCommandPalette(false);
    };

    const hasMessages = messages.length > 0;

    return (
        <div className={cn(
            "flex flex-col w-full bg-transparent text-white relative overflow-hidden",
            hasMessages ? "h-screen" : "min-h-screen items-center justify-center p-6"
        )}>
            <div className="absolute inset-0 w-full h-full overflow-hidden">
                <div className="absolute top-0 left-1/4 w-96 h-96 bg-green-500/10 rounded-full mix-blend-normal filter blur-[128px] animate-pulse" />
                <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full mix-blend-normal filter blur-[128px] animate-pulse delay-700" />
                <div className="absolute top-1/4 right-1/3 w-64 h-64 bg-teal-500/10 rounded-full mix-blend-normal filter blur-[96px] animate-pulse delay-1000" />
            </div>

            {/* ── Messages ──────────────────────────────────── */}
            <AnimatePresence>
                {hasMessages && (
                    <motion.div
                        key="messages"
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
                                        initial={{ opacity: 0, y: 8 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ type: "spring", stiffness: 380, damping: 30 }}
                                        className={cn(
                                            "flex",
                                            msg.role === "user" ? "justify-end" : "flex-col gap-1"
                                        )}
                                    >
                                        {msg.role === "assistant" && (
                                            <GradientText
                                                colors={["#4ade80", "#34d399", "#4ade80"]}
                                                animationSpeed={4}
                                                pauseOnHover={false}
                                                className="text-xs font-semibold tracking-wide"
                                            >
                                                Nutri
                                            </GradientText>
                                        )}
                                        {(msg.role as string) === "error" ? (
                                            <div className="flex items-start gap-2.5 max-w-[85%]">
                                                <div className="shrink-0 mt-0.5 w-5 h-5 rounded-full bg-red-500/20 border border-red-500/30 flex items-center justify-center">
                                                    <span className="text-[10px] text-red-400 font-bold">!</span>
                                                </div>
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="text-[10px] font-semibold text-red-400/80 uppercase tracking-wider">Error</span>
                                                    <p className="text-sm leading-relaxed text-red-200/70 whitespace-pre-wrap">
                                                        {msg.content.replace(/\*\*([^*]+)\*\*/g, "$1")}
                                                    </p>
                                                </div>
                                            </div>
                                        ) : msg.role === "user" ? (
                                            <div className="max-w-[72%] px-4 py-2.5 rounded-2xl rounded-br-sm backdrop-blur-sm bg-white/6 border border-white/8 text-white/90 text-sm leading-relaxed">
                                                {msg.content}
                                            </div>
                                        ) : (
                                            <div className="text-white/80 max-w-[85%] text-sm leading-relaxed prose-chat">
                                                <ReactMarkdown
                                                    remarkPlugins={[remarkGfm]}
                                                    components={{
                                                        h1: ({ children }) => <h1 className="text-base font-bold text-white/90 mt-3 mb-1 first:mt-0">{children}</h1>,
                                                        h2: ({ children }) => <h2 className="text-base font-bold text-white/90 mt-3 mb-1 first:mt-0">{children}</h2>,
                                                        h3: ({ children }) => <h3 className="text-sm font-semibold text-white/85 mt-2.5 mb-0.5 first:mt-0">{children}</h3>,
                                                        h4: ({ children }) => <h4 className="text-sm font-semibold text-white/80 mt-2 mb-0.5 first:mt-0">{children}</h4>,
                                                        p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                                                        strong: ({ children }) => <strong className="font-semibold text-white/95">{children}</strong>,
                                                        em: ({ children }) => <em className="italic text-white/80">{children}</em>,
                                                        ul: ({ children }) => <ul className="my-1.5 space-y-0.5 pl-0">{children}</ul>,
                                                        ol: ({ children }) => <ol className="my-1.5 space-y-0.5 pl-0 list-none counter-reset-[item]">{children}</ol>,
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
                                                                <code className="block bg-white/5 border border-white/10 rounded-lg px-3 py-2 my-2 text-xs font-mono text-green-300/90 whitespace-pre overflow-x-auto">{children}</code>
                                                            ) : (
                                                                <code className="bg-white/[0.07] border border-white/10 rounded px-1.5 py-0.5 text-xs font-mono text-green-300/90">{children}</code>
                                                            );
                                                        },
                                                        pre: ({ children }) => <>{children}</>,
                                                        blockquote: ({ children }) => <blockquote className="border-l-2 border-green-400/30 pl-3 my-2 text-white/60 italic">{children}</blockquote>,
                                                        hr: () => <hr className="my-3 border-white/10" />,
                                                        a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer" className="text-green-400/80 hover:text-green-300 underline underline-offset-2">{children}</a>,
                                                        table: ({ children }) => <div className="overflow-x-auto my-2"><table className="text-xs border-collapse w-full">{children}</table></div>,
                                                        th: ({ children }) => <th className="border border-white/15 px-2 py-1 text-left font-semibold text-white/85 bg-white/4">{children}</th>,
                                                        td: ({ children }) => <td className="border border-white/10 px-2 py-1 text-white/70">{children}</td>,
                                                    }}
                                                >
                                                    {msg.content}
                                                </ReactMarkdown>
                                            </div>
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
                                            Nutri is thinking...
                                        </GradientText>
                                        <TypingDots />
                                    </motion.div>
                                )}
                            </AnimatePresence>
                            <div ref={bottomRef} />
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ── Input area ────────────────────────────────── */}
            <div className={cn(
                "relative z-10",
                hasMessages
                    ? "shrink-0 px-6 pb-6 pt-2"
                    : "w-full max-w-2xl mx-auto"
            )}>
                {!hasMessages && (
                    <motion.div
                        className="space-y-12 mb-0"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, ease: "easeOut" }}
                    >
                        <div className="text-center space-y-3">
                            <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: 0.2, duration: 0.5 }}
                                className="inline-block"
                            >
                                <h1 className="text-3xl font-medium tracking-tight pb-1">
                                    <ShinyText
                                        text="How can I help you today?"
                                        speed={4}
                                        color="rgba(255,255,255,0.55)"
                                        shineColor="rgba(255,255,255,0.95)"
                                        pauseOnHover={false}
                                        className="text-3xl font-medium tracking-tight"
                                    />
                                </h1>
                                <motion.div
                                    className="h-px bg-linear-to-r from-transparent via-white/20 to-transparent"
                                    initial={{ width: 0, opacity: 0 }}
                                    animate={{ width: "100%", opacity: 1 }}
                                    transition={{ delay: 0.5, duration: 0.8 }}
                                />
                            </motion.div>
                            <motion.p
                                className="text-sm text-white/40"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.3 }}
                            >
                                Type a command or ask a question
                            </motion.p>
                        </div>
                    </motion.div>
                )}

                <div className={cn("w-full max-w-2xl mx-auto", !hasMessages && "mt-12")}>
                    <motion.div
                        className="relative backdrop-blur-2xl bg-white/2 rounded-2xl border border-white/5 shadow-2xl"
                        initial={{ scale: 0.98 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.1 }}
                    >
                        {/* Command palette */}
                        <AnimatePresence>
                            {showCommandPalette && (
                                <motion.div
                                    ref={commandPaletteRef}
                                    className="absolute left-4 right-4 bottom-full mb-2 backdrop-blur-xl bg-black/90 rounded-lg z-50 shadow-lg border border-white/10 overflow-hidden"
                                    initial={{ opacity: 0, y: 5 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 5 }}
                                    transition={{ duration: 0.15 }}
                                >
                                    <div className="py-1 bg-black/95">
                                        {commandSuggestions.map((suggestion, index) => (
                                            <motion.div
                                                key={suggestion.prefix}
                                                className={cn(
                                                    "flex items-center gap-2 px-3 py-2 text-xs transition-colors cursor-pointer",
                                                    activeSuggestion === index
                                                        ? "bg-white/10 text-white"
                                                        : "text-white/70 hover:bg-white/5"
                                                )}
                                                onClick={() => selectCommandSuggestion(index)}
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                transition={{ delay: index * 0.03 }}
                                            >
                                                <div className="w-5 h-5 flex items-center justify-center text-white/60">
                                                    {suggestion.icon}
                                                </div>
                                                <div className="font-medium">{suggestion.label}</div>
                                                <div className="text-white/40 text-xs ml-1">
                                                    {suggestion.prefix}
                                                </div>
                                            </motion.div>
                                        ))}
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Model picker */}
                        <AnimatePresence>
                            {showModelPicker && (
                                <motion.div
                                    ref={modelPickerRef}
                                    className="absolute left-4 right-4 bottom-full mb-2 backdrop-blur-xl bg-black/90 rounded-lg z-50 shadow-lg border border-white/10 overflow-hidden"
                                    initial={{ opacity: 0, y: 5 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 5 }}
                                    transition={{ duration: 0.15 }}
                                >
                                    <ModelPicker
                                        selectedModelId={selectedModel}
                                        onSelect={(id) => {
                                            setSelectedModel(id);
                                            setShowModelPicker(false);
                                        }}
                                    />
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className="p-4">
                            <Textarea
                                ref={textareaRef}
                                value={value}
                                onChange={(e) => {
                                    setValue(e.target.value);
                                    adjustHeight();
                                }}
                                onKeyDown={handleKeyDown}
                                onFocus={() => setInputFocused(true)}
                                onBlur={() => setInputFocused(false)}
                                placeholder="Ask about nutrition, meals, recipes…"
                                aria-label="Chat input"
                                containerClassName="w-full"
                                className={cn(
                                    "w-full px-4 py-3",
                                    "resize-none",
                                    "bg-transparent",
                                    "border-none",
                                    "text-white/90 text-sm",
                                    "focus:outline-none",
                                    "placeholder:text-white/20",
                                    "min-h-15"
                                )}
                                style={{
                                    overflow: "hidden",
                                }}
                                showRing={false}
                            />
                        </div>

                        <AnimatePresence>
                            {attachments.length > 0 && (
                                <motion.div
                                    className="px-4 pb-3 flex gap-2 flex-wrap"
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: "auto" }}
                                    exit={{ opacity: 0, height: 0 }}
                                >
                                    {attachments.map((file, index) => (
                                        <motion.div
                                            key={index}
                                            className="flex items-center gap-2 text-xs bg-white/3 py-1.5 px-3 rounded-lg text-white/70"
                                            initial={{ opacity: 0, scale: 0.9 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ opacity: 0, scale: 0.9 }}
                                        >
                                            <span>{file}</span>
                                            <button
                                                onClick={() => removeAttachment(index)}
                                                className="text-white/40 hover:text-white transition-colors"
                                            >
                                                <XIcon className="w-3 h-3" />
                                            </button>
                                        </motion.div>
                                    ))}
                                </motion.div>
                            )}
                        </AnimatePresence>

                        <div className="p-4 border-t border-white/5 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                {/* Model switcher */}
                                <motion.button
                                    type="button"
                                    data-model-button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setShowModelPicker(prev => !prev);
                                        setShowCommandPalette(false);
                                    }}
                                    whileTap={{ scale: 0.94 }}
                                    className={cn(
                                        "p-2 text-white/40 hover:text-white/90 rounded-lg transition-colors relative group",
                                        showModelPicker && "bg-white/10 text-white/90"
                                    )}
                                    title="Switch model"
                                >
                                    <Bot className="w-4 h-4" />
                                    <motion.span
                                        className="absolute inset-0 bg-white/5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                        layoutId="button-highlight-model"
                                    />
                                </motion.button>

                                {/* Command palette toggle */}
                                <motion.button
                                    type="button"
                                    data-command-button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setShowCommandPalette(prev => !prev);
                                        setShowModelPicker(false);
                                    }}
                                    whileTap={{ scale: 0.94 }}
                                    className={cn(
                                        "p-2 text-white/40 hover:text-white/90 rounded-lg transition-colors relative group",
                                        showCommandPalette && "bg-white/10 text-white/90"
                                    )}
                                >
                                    <Command className="w-4 h-4" />
                                    <motion.span
                                        className="absolute inset-0 bg-white/5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                        layoutId="button-highlight-cmd"
                                    />
                                </motion.button>

                                {/* Settings */}
                                <motion.button
                                    type="button"
                                    onClick={() => setSettingsDialogOpened()}
                                    whileTap={{ scale: 0.94 }}
                                    className="p-2 text-white/40 hover:text-white/90 rounded-lg transition-colors relative group"
                                    title="Settings"
                                >
                                    <Settings className="w-4 h-4" />
                                    <motion.span
                                        className="absolute inset-0 bg-white/5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                        layoutId="button-highlight-settings"
                                    />
                                </motion.button>

                                {hasMessages && (
                                    <motion.button
                                        type="button"
                                        onClick={clearChat}
                                        whileTap={{ scale: 0.94 }}
                                        className="p-2 text-white/40 hover:text-white/90 rounded-lg transition-colors relative group"
                                        title="Clear chat"
                                    >
                                        <XIcon className="w-4 h-4" />
                                    </motion.button>
                                )}
                            </div>

                            <motion.button
                                type="button"
                                onClick={handleSendMessage}
                                whileHover={{ scale: 1.01 }}
                                whileTap={{ scale: 0.98 }}
                                disabled={isTyping || !value.trim()}
                                className={cn(
                                    "px-4 py-2 rounded-lg text-sm font-medium transition-all",
                                    "flex items-center gap-2",
                                    value.trim()
                                        ? "bg-white text-[#0A0A0B] shadow-lg shadow-white/10"
                                        : "bg-white/5 text-white/40"
                                )}
                            >
                                {isTyping ? (
                                    <LoaderIcon className="w-4 h-4 animate-[spin_2s_linear_infinite]" />
                                ) : (
                                    <SendIcon className="w-4 h-4" />
                                )}
                                <span>Send</span>
                            </motion.button>
                        </div>
                    </motion.div>

                    {!hasMessages && (
                        <div className="flex flex-wrap items-center justify-center gap-2 mt-12">
                            {commandSuggestions.map((suggestion, index) => (
                                <motion.button
                                    key={suggestion.prefix}
                                    onClick={() => selectCommandSuggestion(index)}
                                    className="flex items-center gap-2 px-3 py-2 bg-white/2 hover:bg-white/5 rounded-lg text-sm text-white/60 hover:text-white/90 transition-all relative group"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                >
                                    {suggestion.icon}
                                    <span>{suggestion.label}</span>
                                    <motion.div
                                        className="absolute inset-0 border border-white/5 rounded-lg"
                                        initial={false}
                                        animate={{
                                            opacity: [0, 1],
                                            scale: [0.98, 1],
                                        }}
                                        transition={{
                                            duration: 0.3,
                                            ease: "easeOut",
                                        }}
                                    />
                                </motion.button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Mouse glow */}
            {inputFocused && (
                <motion.div
                    className="fixed w-200 h-200 rounded-full pointer-events-none z-0 opacity-[0.02] bg-linear-to-r from-green-500 via-emerald-500 to-teal-500 blur-[96px]"
                    animate={{
                        x: mousePosition.x - 400,
                        y: mousePosition.y - 400,
                    }}
                    transition={{
                        type: "spring",
                        damping: 25,
                        stiffness: 150,
                        mass: 0.5,
                    }}
                />
            )}

            {/* Settings dialog (controlled via store) */}
            <div className="hidden">
                <SettingsView />
            </div>
        </div>
    );
}

function TypingDots() {
    return (
        <div className="w-full h-0.5 rounded-full bg-white/10 overflow-hidden">
            <motion.div
                className="h-full w-7 rounded-full"
                style={{
                    background: "linear-gradient(90deg, transparent, #4ade80, #34d399, transparent)",
                }}
                animate={{ x: [-28, 28, -28] }}
                transition={{
                    duration: 1.6,
                    repeat: Infinity,
                    ease: "easeInOut",
                }}
            />
        </div>
    );
}

const rippleKeyframes = `
@keyframes ripple {
  0% { transform: scale(0.5); opacity: 0.6; }
  100% { transform: scale(2); opacity: 0; }
}
`;

if (typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.innerHTML = rippleKeyframes;
    document.head.appendChild(style);
}
