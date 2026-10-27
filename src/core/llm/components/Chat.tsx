"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AnimatePresence } from "motion/react";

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

    const hasMessages = messages.length > 0;

    return (
        <div
            className={cn(
                "flex flex-col w-full bg-transparent text-foreground relative overflow-hidden",
                hasMessages ? "h-full" : "min-h-full items-center justify-center p-6"
            )}
        >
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
                                onConfirm={async (recipe, boardId, boardTitle) => {
                                    clearPendingRecipe();
                                    disableExport();
                                    try {
                                        await writePendingImport(boardId, recipe);
                                        resolveExport(true, recipe.recipeTitle);
                                        toast.success(`Added to ${boardTitle}`, {
                                            action: {
                                                label: "Open board →",
                                                onClick: () => router.push(`/board?room=${boardId}`),
                                            },
                                        });
                                    } catch {
                                        resolveExport(false);
                                        toast.error("Export failed — please try again");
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

        </div>
    );
}