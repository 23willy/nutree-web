"use client";

import { motion } from "framer-motion";
import { ChevronRight, Refrigerator } from "lucide-react";
import type { RecipeSuggestion } from "@/core/recipes/types/recipeSuggestion";

interface Props {
    suggestions: RecipeSuggestion[];
    onSelect: (name: string) => void;
}

export function RecipeSuggestionCards({ suggestions, onSelect }: Props) {
    return (
        <div className="rounded-xl border border-foreground/8 overflow-hidden max-w-[85%]">
            <div className="px-3 py-2 flex items-center gap-2 border-b border-foreground/6 bg-foreground/[0.02]">
                <Refrigerator className="w-3.5 h-3.5 text-green-400/70 shrink-0" />
                <span className="text-[11px] font-medium text-foreground/35 tracking-wide">
                    What you can cook
                </span>
            </div>

            {suggestions.map((s, i) => (
                <motion.button
                    key={i}
                    type="button"
                    onClick={() => onSelect(s.name)}
                    className="w-full text-left px-3 py-2.5 flex items-start justify-between gap-3 hover:bg-foreground/[0.04] transition-colors border-b border-foreground/6 last:border-0 group"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.07, duration: 0.25, ease: "easeOut" }}
                >
                    <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="text-sm font-medium text-foreground/80 group-hover:text-foreground/95 transition-colors">
                            {s.name}
                        </span>
                        <span className="text-xs text-foreground/40 leading-snug">
                            {s.why}
                        </span>
                        {s.missing.length > 0 && (
                            <div className="flex gap-1 mt-1 flex-wrap">
                                {s.missing.map((m) => (
                                    <span
                                        key={m}
                                        className="text-[10px] px-1.5 py-0.5 rounded bg-foreground/[0.05] text-foreground/30 border border-foreground/8"
                                    >
                                        + {m}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-foreground/15 group-hover:text-foreground/35 shrink-0 mt-0.5 transition-colors" />
                </motion.button>
            ))}
        </div>
    );
}