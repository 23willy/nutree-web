"use client";

import { useMemo } from "react";
import { motion } from "motion/react";
import { Check, Clock } from "lucide-react";

import { cn } from "@/lib/utils";
import { isModelUnavailable } from "@/core/llm/hooks/useNutritionChat";
import { PROVIDER_MODELS } from "@/core/llm/models";
import { PROVIDER_CONFIG, type LLMProvider } from "@/core/llm/types/providers";
import { useAPIKeyStore } from "@/core/llm/stores/APIKeyStore";
import { useTranslation } from "@/core/settings/hooks/useTranslation";

export function ModelPicker({
    selectedModelId,
    onSelect,
}: {
    selectedModelId: string;
    onSelect: (modelId: string) => void;
}) {
    const apiKeys = useAPIKeyStore((s) => s.apiKeys);
    const { t } = useTranslation("chat");

    const availableModels = useMemo(() =>
        (Object.keys(PROVIDER_MODELS) as LLMProvider[])
            .filter((provider) => apiKeys[provider])
            .flatMap((provider) =>
                PROVIDER_MODELS[provider].map((m) => ({ ...m, provider: PROVIDER_CONFIG[provider].label }))
            ),
        [apiKeys]
    );

    let lastProvider: string | null = null;

    return (
        <div className="bg-popover">
            {availableModels.length === 0 ? (
                <p className="px-3 py-2 text-xs text-muted-foreground">{t("models.noKeys")}</p>
            ) : (
                <div className="overflow-y-auto max-h-56 py-1 scrollbar-thin-theme">
                    {availableModels.map((model, index) => {
                        const showProviderHeading = model.provider !== lastProvider;
                        lastProvider = model.provider;
                        const unavailable = isModelUnavailable(model.id);
                        return (
                            <div key={model.id}>
                                {showProviderHeading && (
                                    <div className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                                        {model.provider}
                                    </div>
                                )}
                            <motion.div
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
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}