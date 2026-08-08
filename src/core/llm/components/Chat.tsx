"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { motion, AnimatePresence, useMotionValue, useSpring } from "motion/react";

import { cn } from "@/lib/utils";
import { useNutritionChat } from "@/core/llm/hooks/useNutritionChat";
import { useChatInput } from "@/core/llm/hooks/useChatInput";
import { ChatMessages } from "@/core/llm/components/chat/ChatMessages";
import { ChatComposer } from "@/core/llm/components/chat/ChatComposer";
import { RecipeExportCard } from "@/core/llm/components/RecipeExportCard";
import { writePendingImport } from "@/board/liveblocksImport";

export function AIChat() {
    const router = useRouter();
    const {
        sendMessage,
        isLoading: isTyping,
        isExporting,
        messages,
        clearChat,
        selectedModel,
        setSelectedModel,
        pendingRecipe,
        clearPendingRecipe,
        canExport,
        disableExport,
        resolveExport,
    } = useNutritionChat();

    const input = useChatInput(sendMessage);

    // Mouse glow spring — follows the cursor while the input is focused
    const mouseX = useMotionValue(0);
    const mouseY = useMotionValue(0);
    const springX = useSpring(mouseX, { damping: 25, stiffness: 150, mass: 0.5 });
    const springY = useSpring(mouseY, { damping: 25, stiffness: 150, mass: 0.5 });

    useEffect(() => {
        const update = (e: MouseEvent) => {
            mouseX.set(e.clientX - 400);
            mouseY.set(e.clientY - 400);
        };
        window.addEventListener('mousemove', update);
        return () => window.removeEventListener('mousemove', update);
    }, [mouseX, mouseY]);

    const hasMessages = messages.length > 0;

    return (
        <div
            className={cn(
                "flex flex-col w-full bg-transparent text-foreground relative overflow-hidden",
                hasMessages ? "h-full" : "min-h-full items-center justify-center p-6"
            )}
        >
            <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
                <div className="absolute top-0 left-1/4 w-96 h-96 bg-green-500/8 rounded-full mix-blend-normal filter blur-[128px] animate-pulse" />
                <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-500/8 rounded-full mix-blend-normal filter blur-[128px] animate-pulse delay-700" />
                <div className="absolute top-1/4 right-1/3 w-64 h-64 bg-teal-500/8 rounded-full mix-blend-normal filter blur-[96px] animate-pulse delay-1000" />
            </div>

            {/* ── Messages ──────────────────────────────────── */}
            <AnimatePresence>
                {hasMessages && (
                    <ChatMessages
                        key="messages"
                        messages={messages}
                        isTyping={isTyping}
                        isExporting={isExporting}
                        onSuggestionSelect={input.handleSuggestionSelect}
                    />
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
            <ChatComposer
                input={input}
                hasMessages={hasMessages}
                isTyping={isTyping}
                canExport={canExport}
                hasPendingRecipe={!!pendingRecipe}
                selectedModel={selectedModel}
                onSelectModel={setSelectedModel}
                onClearChat={clearChat}
            />

            {/* Mouse glow */}
            {input.inputFocused && (
                <motion.div
                    className="fixed w-200 h-200 rounded-full pointer-events-none z-0 opacity-[0.02] bg-linear-to-r from-green-500 via-emerald-500 to-teal-500 blur-[96px]"
                    style={{ x: springX, y: springY }}
                />
            )}

        </div>
    );
}