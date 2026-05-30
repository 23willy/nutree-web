"use client";

import { useEffect, useRef, useCallback } from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
    Bot,
    Settings,
    SendIcon,
    XIcon,
    LoaderIcon,
    Command,
    Check,
    Clock,
    ShoppingCart,
} from "lucide-react";
import { motion, AnimatePresence, useMotionValue, useSpring } from "framer-motion";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { useNutritionChat, isModelUnavailable } from "@/core/llm/hooks/useNutritionChat";
import { commands, resolveCommand } from "@/core/llm/commands";
import { useUserStore } from "@/user/stores/UserStore";
import type { UserProfile } from "@/user/stores/UserStore";

import GradientText from "@/components/ui/GradientText";
import { RecipeExportCard } from "@/components/chat/RecipeExportCard";
import { RecipeSuggestionCards } from "@/components/chat/RecipeSuggestionCards";
import { writePendingImport } from "@/lib/liveblocksImport";
import { Textarea } from "@/components/ui/textarea";
import { useAPIKeyStore } from "@/core/llm/stores/APIKeyStore";
import { useSettingsStore } from "@/settings/stores/SettingsStore";
import { GEMINI_MODELS } from "@/core/llm/providers/gemini";
import { SettingsView } from "@/settings/views/SettingsView";

import { useShallow } from "zustand/react/shallow";
import { useTranslation } from "@/settings/hooks/useTranslation";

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

// ─── Model Picker ─────────────────────────────────────────────────────────────

function ModelPicker({
    selectedModelId,
    onSelect,
}: {
    selectedModelId: string;
    onSelect: (modelId: string) => void;
}) {
    const getAPIKey = useAPIKeyStore((s) => s.getAPIKey);
    const { t } = useTranslation("chat");

    const availableModels = [
        ...(getAPIKey("googleGemini")
            ? GEMINI_MODELS.map((m) => ({ ...m, provider: "Google Gemini" }))
            : []),
    ];

    return (
        <div className="bg-popover">
            {availableModels.length === 0 ? (
                <p className="px-3 py-2 text-xs text-muted-foreground">{t("models.noKeys")}</p>
            ) : (
                <div className="overflow-y-auto max-h-56 py-1 scrollbar-thin-theme">
                    {availableModels.map((model, index) => {
                        const unavailable = isModelUnavailable(model.id);
                        return (
                            <motion.div
                                key={model.id}
                                className={cn(
                                    "flex items-center justify-between gap-2 px-3 py-2 text-xs transition-colors",
                                    unavailable
                                        ? "opacity-40 cursor-not-allowed"
                                        : "cursor-pointer",
                                    !unavailable && selectedModelId === model.id
                                        ? "bg-foreground/10 text-foreground"
                                        : !unavailable
                                        ? "text-foreground/70 hover:bg-foreground/5"
                                        : "text-muted-foreground"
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
                                            <span className="px-1 py-0.5 text-[9px] font-semibold uppercase tracking-wide rounded bg-green-500/15 text-green-600 dark:text-green-400/90 border border-green-500/20 leading-none">
                                                {t("models.recommended")}
                                            </span>
                                        )}
                                    </div>
                                    <span className="text-muted-foreground">{model.provider}</span>
                                </div>
                                {unavailable ? (
                                    <div className="flex items-center gap-1 text-amber-400/70">
                                        <Clock className="w-3 h-3 shrink-0" />
                                        <span className="text-[10px]">1h</span>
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
    const router = useRouter();
    const [value, setValue] = useState("");
    const { sendMessage, isLoading: isTyping, isExporting, messages, clearChat, selectedModel, setSelectedModel, pendingRecipe, clearPendingRecipe, canExport, disableExport, resolveExport } = useNutritionChat();
    const [activeSuggestion, setActiveSuggestion] = useState<number>(-1);
    const [showCommandPalette, setShowCommandPalette] = useState(false);
    const [showModelPicker, setShowModelPicker] = useState(false);
    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);
    const springX = useSpring(mouseX, { damping: 25, stiffness: 150, mass: 0.5 });
    const springY = useSpring(mouseY, { damping: 25, stiffness: 150, mass: 0.5 });
    const { textareaRef, adjustHeight } = useAutoResizeTextarea({
        minHeight: 60,
        maxHeight: 200,
    });
    const [inputFocused, setInputFocused] = useState(false);
    const commandPaletteRef = useRef<HTMLDivElement>(null);
    const modelPickerRef = useRef<HTMLDivElement>(null);
    const bottomRef = useRef<HTMLDivElement>(null);
    const setSettingsDialogOpened = useSettingsStore((s) => s.setSettingsDialogOpened);
    const userProfile = useUserStore(useShallow((s): UserProfile => ({
        name: s.name, age: s.age, gender: s.gender,
        weight: s.weight, height: s.height, activityLevel: s.activityLevel,
        selectedWeightGoal: s.selectedWeightGoal, nutritionGoals: s.nutritionGoals,
        nutritionPreferences: s.nutritionPreferences, weeklyBudget: s.weeklyBudget,
        householdSize: s.householdSize,
    })));

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isTyping]);

    useEffect(() => {
        if (value.startsWith('/') && !value.includes(' ')) {
            setShowCommandPalette(true);
            const matchingSuggestionIndex = commands.findIndex(
                (cmd) => cmd.prefix.startsWith(value)
            );
            setActiveSuggestion(matchingSuggestionIndex >= 0 ? matchingSuggestionIndex : -1);
        } else {
            setShowCommandPalette(false);
        }
    }, [value]);

    useEffect(() => {
        const update = (e: MouseEvent) => {
            mouseX.set(e.clientX - 400);
            mouseY.set(e.clientY - 400);
        };
        window.addEventListener('mousemove', update);
        return () => window.removeEventListener('mousemove', update);
    }, [mouseX, mouseY]);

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
                setActiveSuggestion(prev => prev < commands.length - 1 ? prev + 1 : 0);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveSuggestion(prev => prev > 0 ? prev - 1 : commands.length - 1);
            } else if (e.key === 'Tab' || e.key === 'Enter') {
                e.preventDefault();
                if (activeSuggestion >= 0) {
                    setValue(commands[activeSuggestion].prefix + ' ');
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

    const handleSuggestionSelect = useCallback((name: string) => {
        const cmd = commands.find(c => c.prefix === "/recipe")!;
        const prompt = cmd.buildPrompt({ args: name, profile: userProfile });
        sendMessage(prompt, `/recipe ${name}`, { setsRecipeContext: true });
    }, [sendMessage, userProfile]);

    const handleSendMessage = () => {
        if (value.trim()) {
            const raw = value.trim();
            const resolved = resolveCommand(raw);
            if (resolved) {
                const prompt = resolved.command.buildPrompt({ args: resolved.args, profile: userProfile });
                sendMessage(prompt, raw, {
                    parseAsRecipe: resolved.command.prefix === "/export",
                    setsRecipeContext: resolved.command.prefix === "/recipe",
                    parseAsSuggestions: resolved.command.prefix === "/leftovers",
                });
            } else {
                sendMessage(raw);
            }
            setValue("");
            adjustHeight(true);
        }
    };

    const selectCommandSuggestion = (index: number) => {
        const cmd = commands[index];

        if (cmd.paramHint) {
            // Command expects arguments — fill the input so the user can complete it
            setValue(cmd.prefix + " ");
            setShowCommandPalette(false);
            textareaRef.current?.focus();
            return;
        }

        const prompt = cmd.buildPrompt({ args: "", profile: userProfile });
        sendMessage(prompt, cmd.prefix, { setsRecipeContext: cmd.prefix === "/recipe" });
        setShowCommandPalette(false);
    };

    const { t } = useTranslation("chat");
    const cmdT = (prefix: string, field: "label" | "paramHint"): string | undefined => {
        const key = `commands.${prefix.slice(1)}.${field}`;
        const result = t(key);
        return result === key ? undefined : result;
    };

    const hasMessages = messages.length > 0;

    return (
        <div
            className={cn(
                "flex flex-col w-full bg-transparent text-foreground relative overflow-hidden",
                hasMessages ? "h-full" : "min-h-full items-center justify-center p-6"
            )}
        >
            <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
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
                                                onSelect={handleSuggestionSelect}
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
                                                    components={{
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
                                                    }}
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
                )}
            </AnimatePresence>

            {/* ── Recipe export card ───────────────────────── */}
            <AnimatePresence>
                {pendingRecipe && (
                    <div className="relative z-10 shrink-0">
                        <div className="absolute -top-14 inset-x-0 h-14 pointer-events-none bg-linear-to-b from-transparent to-background/90" />
                        <div className="pb-2">
                            <RecipeExportCard
                                recipe={pendingRecipe}
                                onConfirm={async (recipe, roomId, boardTitle) => {
                                    clearPendingRecipe();
                                    disableExport();
                                    try {
                                        await writePendingImport(roomId, recipe);
                                        resolveExport(true, recipe.recipeTitle);
                                        const slug = roomId.replace("nutree:board:", "");
                                        toast.success(`Added to ${boardTitle}`, {
                                            action: {
                                                label: "Open board →",
                                                onClick: () => router.push(`/board?room=${slug}`),
                                            },
                                        });
                                    } catch {
                                        resolveExport(false);
                                        toast.error("Export failed — try again");
                                    }
                                }}
                                onSkip={() => {
                                    clearPendingRecipe();
                                    resolveExport(false);
                                }}
                            />
                        </div>
                    </div>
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
                                <h1 className="text-2xl font-semibold tracking-tight text-foreground/90">
                                    {t("emptyState.heading")}
                                </h1>
                            </motion.div>
                            <motion.p
                                className="text-sm text-foreground/40"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.3 }}
                            >
                                {t("emptyState.subtitle")}
                            </motion.p>
                        </div>
                    </motion.div>
                )}

                <div className={cn("w-full max-w-2xl mx-auto", !hasMessages && "mt-12")}>
                    <motion.div
                        className="relative backdrop-blur-2xl bg-foreground/2 rounded-2xl border border-border shadow-2xl"
                        initial={{ scale: 0.98 }}
                        animate={{ scale: 1 }}
                        transition={{ delay: 0.1 }}
                    >
                        {/* Command palette */}
                        <AnimatePresence>
                            {showCommandPalette && (
                                <motion.div
                                    ref={commandPaletteRef}
                                    className="absolute left-4 right-4 bottom-full mb-2 backdrop-blur-xl bg-popover rounded-lg z-50 shadow-lg border border-border overflow-hidden"
                                    initial={{ opacity: 0, y: 5 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 5 }}
                                    transition={{ duration: 0.15 }}
                                >
                                    <div className="py-1">
                                        {commands.filter(c => !c.hidden).map((cmd, index) => (
                                            <motion.div
                                                key={cmd.prefix}
                                                className={cn(
                                                    "flex items-center gap-2 px-3 py-2 text-xs transition-colors cursor-pointer",
                                                    activeSuggestion === index
                                                        ? "bg-foreground/10 text-foreground"
                                                        : "text-foreground/70 hover:bg-foreground/5"
                                                )}
                                                onClick={() => selectCommandSuggestion(index)}
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                transition={{ delay: index * 0.03 }}
                                            >
                                                <div className="w-5 h-5 flex items-center justify-center text-muted-foreground">
                                                    {cmd.icon}
                                                </div>
                                                <div className="font-medium">{cmdT(cmd.prefix, "label") ?? cmd.label}</div>
                                                <div className="text-muted-foreground text-xs ml-1">
                                                    {cmd.prefix}{cmd.paramHint ? ` ${cmdT(cmd.prefix, "paramHint") ?? cmd.paramHint}` : ""}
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
                                    className="absolute left-4 right-4 bottom-full mb-2 backdrop-blur-xl bg-popover rounded-lg z-50 shadow-lg border border-border overflow-hidden"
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
                                placeholder={t("input.placeholder")}
                                aria-label="Chat input"
                                className={cn(
                                    "w-full px-4 py-3",
                                    "resize-none",
                                    "bg-transparent",
                                    "border-none",
                                    "text-foreground/90 text-sm",
                                    "focus-visible:ring-0 focus-visible:ring-offset-0",
                                    "placeholder:text-muted-foreground",
                                    "min-h-15"
                                )}
                                style={{
                                    overflow: "hidden",
                                }}
                            />
                        </div>

                        <div className="p-4 border-t border-border flex items-center justify-between gap-4">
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
                                        "p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors relative group",
                                        showModelPicker && "bg-foreground/10 text-foreground"
                                    )}
                                    title={t("models.switchModel")}
                                >
                                    <Bot className="w-4 h-4" />
                                    <motion.span
                                        className="absolute inset-0 bg-foreground/5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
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
                                        "p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors relative group",
                                        showCommandPalette && "bg-foreground/10 text-foreground"
                                    )}
                                >
                                    <Command className="w-4 h-4" />
                                    <motion.span
                                        className="absolute inset-0 bg-foreground/5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                        layoutId="button-highlight-cmd"
                                    />
                                </motion.button>

                                {/* Settings */}
                                <motion.button
                                    type="button"
                                    onClick={() => setSettingsDialogOpened()}
                                    whileTap={{ scale: 0.94 }}
                                    className="p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors relative group"
                                    title="Settings"
                                >
                                    <Settings className="w-4 h-4" />
                                    <motion.span
                                        className="absolute inset-0 bg-foreground/5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                                        layoutId="button-highlight-settings"
                                    />
                                </motion.button>

                                {hasMessages && (
                                    <motion.button
                                        type="button"
                                        onClick={clearChat}
                                        whileTap={{ scale: 0.94 }}
                                        className="p-2 text-muted-foreground hover:text-foreground rounded-lg transition-colors relative group"
                                        title={t("actions.clearChat")}
                                    >
                                        <XIcon className="w-4 h-4" />
                                    </motion.button>
                                )}

                            </div>

                            <div className="flex items-center gap-2">
                                <AnimatePresence>
                                    {canExport && !pendingRecipe && !isTyping && (
                                        <motion.button
                                            key="export-btn"
                                            type="button"
                                            initial={{ opacity: 0, x: 6 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            exit={{ opacity: 0, x: 6 }}
                                            whileTap={{ scale: 0.94 }}
                                            onClick={() => {
                                                const cmd = commands.find(c => c.prefix === "/export")!;
                                                const prompt = cmd.buildPrompt({ args: "", profile: userProfile });
                                                sendMessage(prompt, "Please export the recipe to my board.", { parseAsRecipe: true });
                                            }}
                                            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-green-400 hover:text-green-300 bg-green-400/10 hover:bg-green-400/15 rounded-lg transition-colors"
                                        >
                                            <ShoppingCart className="w-3.5 h-3.5" />
                                            {t("actions.export")}
                                        </motion.button>
                                    )}
                                </AnimatePresence>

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
                                            ? "bg-foreground text-background shadow-lg"
                                            : "bg-foreground/5 text-muted-foreground"
                                    )}
                                >
                                    {isTyping ? (
                                        <LoaderIcon className="w-4 h-4 animate-[spin_2s_linear_infinite]" />
                                    ) : (
                                        <SendIcon className="w-4 h-4" />
                                    )}
                                    <span>{t("actions.send")}</span>
                                </motion.button>
                            </div>
                        </div>
                    </motion.div>

                    {!hasMessages && (
                        <div className="flex flex-wrap items-center justify-center gap-2 mt-12">
                            {commands.filter(c => !c.hidden).map((cmd, index) => (
                                <motion.button
                                    key={cmd.prefix}
                                    onClick={() => selectCommandSuggestion(index)}
                                    className="flex items-center gap-2 px-3 py-2 bg-foreground/2 hover:bg-foreground/5 rounded-lg text-sm text-foreground/60 hover:text-foreground/90 transition-all relative group"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: index * 0.1 }}
                                >
                                    {cmd.icon}
                                    <span>{cmdT(cmd.prefix, "label") ?? cmd.label}</span>
                                    <motion.div
                                        className="absolute inset-0 border border-border/50 rounded-lg"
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
                    style={{ x: springX, y: springY }}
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

