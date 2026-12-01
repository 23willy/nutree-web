import { useRef } from "react";
import { cn } from "@/lib/utils";
import { typeClass } from "@/lib/type-scale";
import { fontWeights } from "@/lib/font-weight";
import { useFluidHover, useRegisterFluidHoverItem } from "@/hooks/use-fluid-hover";
import { FluidHoverHighlight } from "@/components/fluid-hover-highlight";
import { ChatSuggestion } from "@/features/chat/chat.schemas";
import { useTranslation } from "@/features/settings/hooks/useTranslation";

type SuggestionListProps = {
    suggestions: ChatSuggestion[];
    onPick: (name: string) => void;
};

export function SuggestionList({ suggestions, onPick }: SuggestionListProps) {
    const { t } = useTranslation("chat");
    const containerRef = useRef<HTMLDivElement>(null);
    const hover = useFluidHover(containerRef, { axis: "y" });

    return (
        <div className="rounded-xl border bg-card p-1">
            <p className={cn(typeClass("caption"), "px-3 pt-2 pb-1 text-muted-foreground")}>{t("suggestions.title")}</p>
            <div ref={containerRef} {...hover.handlers} className="relative flex flex-col">
                <FluidHoverHighlight hover={hover} className="rounded-lg" />
                {suggestions.map((suggestion, index) => (
                    <SuggestionRow
                        key={suggestion.name}
                        index={index}
                        registerItem={hover.registerItem}
                        suggestion={suggestion}
                        onPick={onPick}
                    />
                ))}
            </div>
        </div>
    );
}

type SuggestionRowProps = {
    index: number;
    registerItem: (index: number, element: HTMLElement | null) => void;
    suggestion: ChatSuggestion;
    onPick: (name: string) => void;
};

function SuggestionRow({ index, registerItem, suggestion, onPick }: SuggestionRowProps) {
    const { t } = useTranslation("chat");
    const ref = useRef<HTMLButtonElement>(null);
    useRegisterFluidHoverItem(registerItem, index, ref);

    const missing = suggestion.missing.map((ingredient) => ingredient.name).join(", ");

    return (
        <button
            ref={ref}
            type="button"
            onClick={() => onPick(suggestion.name)}
            className="relative flex w-full flex-col items-start gap-0.5 rounded-lg px-3 py-2 text-left"
        >
            <span className={typeClass("body")} style={{ fontVariationSettings: fontWeights.semibold }}>
                {suggestion.name}
            </span>
            <span className={cn(typeClass("caption"), "text-muted-foreground")}>{suggestion.reason}</span>
            {missing !== "" && (
                <span className={cn(typeClass("caption"), "text-muted-foreground")}>
                    {t("suggestions.missing", { items: missing })}
                </span>
            )}
        </button>
    );
}
