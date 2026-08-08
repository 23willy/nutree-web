"use client";

import { motion, AnimatePresence } from "motion/react";
import {
    Bot,
    Settings,
    SendIcon,
    XIcon,
    LoaderIcon,
    Command,
    ShoppingCart,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import { visibleCommands, type ChatInputController } from "@/core/llm/hooks/useChatInput";
import { ModelPicker } from "@/core/llm/components/chat/ModelPicker";
import { useSettingsStore } from "@/core/settings/stores/SettingsStore";
import { useTranslation } from "@/core/settings/hooks/useTranslation";

interface ChatComposerProps {
    input: ChatInputController;
    hasMessages: boolean;
    isTyping: boolean;
    canExport: boolean;
    hasPendingRecipe: boolean;
    selectedModel: string;
    onSelectModel: (modelId: string) => void;
    onClearChat: () => void;
}

export function ChatComposer({
    input,
    hasMessages,
    isTyping,
    canExport,
    hasPendingRecipe,
    selectedModel,
    onSelectModel,
    onClearChat,
}: ChatComposerProps) {
    const {
        value,
        textareaRef,
        adjustHeight,
        setInputFocused,
        showCommandPalette,
        setShowCommandPalette,
        showModelPicker,
        setShowModelPicker,
        activeSuggestion,
        commandPaletteRef,
        modelPickerRef,
        handleValueChange,
        handleKeyDown,
        handleSendMessage,
        selectCommandSuggestion,
        handleExport,
    } = input;

    const setSettingsDialogOpened = useSettingsStore((s) => s.setSettingsDialogOpened);

    const { t } = useTranslation("chat");
    const cmdT = (prefix: string, field: "label" | "paramHint"): string | undefined => {
        const key = `commands.${prefix.slice(1)}.${field}`;
        const result = t(key);
        return result === key ? undefined : result;
    };

    return (
        <div className={cn(
            "relative z-10",
            hasMessages
                ? "shrink-0 px-6 pb-6 pt-2"
                : "w-full max-w-2xl mx-auto"
        )}>
            {!hasMessages && (
                <motion.div
                    className="mb-8 text-center"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                >
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground/90">
                        {t("emptyState.heading")}
                    </h1>
                </motion.div>
            )}

            <div className={cn("w-full max-w-2xl mx-auto")}>
                <motion.div
                    className="relative backdrop-blur-2xl bg-foreground/2 rounded-2xl border border-border shadow-2xl"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08, duration: 0.4, ease: "easeOut" }}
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
                                    {visibleCommands.map((cmd, index) => (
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
                                        onSelectModel(id);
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
                                handleValueChange(e.target.value);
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
                                    onClick={onClearChat}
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
                                {canExport && !hasPendingRecipe && !isTyping && (
                                    <motion.button
                                        key="export-btn"
                                        type="button"
                                        initial={{ opacity: 0, x: 6 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 6 }}
                                        whileTap={{ scale: 0.94 }}
                                        onClick={handleExport}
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

                <AnimatePresence>
                    {!hasMessages && (
                        <motion.div
                            key="chips"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.35, ease: "easeOut", delay: 0.2 }}
                        >
                            <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
                                {visibleCommands.map((cmd, index) => (
                                    <motion.button
                                        key={cmd.prefix}
                                        onClick={() => selectCommandSuggestion(index)}
                                        className="flex items-center gap-2 px-3 py-2 bg-foreground/2 hover:bg-foreground/5 rounded-lg text-sm text-foreground/60 hover:text-foreground/90 transition-colors border border-border/40"
                                        whileTap={{ scale: 0.97 }}
                                    >
                                        {cmd.icon}
                                        <span>{cmdT(cmd.prefix, "label") ?? cmd.label}</span>
                                    </motion.button>
                                ))}
                            </div>
                            <p className="mt-6 text-center text-xs text-foreground/25">
                                {t("emptyState.disclaimer")}
                            </p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}