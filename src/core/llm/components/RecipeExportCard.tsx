"use client";

import { useState } from "react";

import { motion, AnimatePresence } from "framer-motion";
import { ShoppingCart, X, Check } from "lucide-react";

import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";

import ShinyText from "@/components/effects/ShinyText";

import { cn } from "@/lib/utils";

import type { ParsedRecipe, ExportIngredient } from "@/core/recipes/types/recipeExport";

import { useTranslation } from "@/core/settings/hooks/useTranslation";
import { useBoards } from "@/board/hooks/useBoards";

interface Props {
    recipe: ParsedRecipe;
    onConfirm: (recipe: ParsedRecipe, boardId: string, boardTitle: string) => void;
    onSkip: () => void;
}

function formatIngredient(i: ExportIngredient): string {
    if (!i.amount) return `${i.name} — ${i.unit}`;
    return `${i.amount} ${i.unit}  ${i.name}`;
}

export function RecipeExportCard({ recipe, onConfirm, onSkip }: Props) {
    const { t } = useTranslation("boards");
    const { boards, status } = useBoards();

    const [isExporting, setIsExporting] = useState(false);
    const [selectedId, setSelectedId] = useState<string | null>(null);

    // permission check - viewers can't export
    const targets = boards.filter((board) => board.role !== "viewer");

    // resolve by id so a deleted board falls back instead of pointing at nothing
    const selected = targets.find((board) => board.id === selectedId) ?? targets[0] ?? null;

    const isLoading = status === "idle" || status === "loading";

    const handleConfirm = () => {
        if (!selected) {
            return;
        }

        setIsExporting(true);
        setTimeout(() => onConfirm(recipe, selected.id, selected.title), 700);
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="w-full max-w-2xl mx-auto px-6"
        >
            <Card className="bg-background/60 backdrop-blur-xl border-border shadow-xl">
                <CardHeader className="px-4 py-3 flex flex-row items-center gap-2.5 space-y-0">
                    <ShoppingCart className="w-3.5 h-3.5 text-green-400 shrink-0" />
                    <span className="text-xs font-semibold text-foreground/70 tracking-wide">
                          {t("export.heading")}
                      </span>
                    <span className="ml-auto text-xs text-foreground/40 font-medium truncate max-w-[180px]">
                          {recipe.recipeTitle}
                      </span>
                </CardHeader>

                <Separator />

                <CardContent className="px-4 py-3 max-h-36 overflow-y-auto scrollbar-thin-theme">
                    <ul className="flex flex-col gap-1.5">
                        {recipe.ingredients.map((ing, i) => (
                            <li key={i} className="flex items-baseline gap-2 text-xs">
                                <span className="text-green-400/60 shrink-0">–</span>
                                <span className="text-foreground/70">{formatIngredient(ing)}</span>
                            </li>
                        ))}
                    </ul>
                </CardContent>

                <Separator />

                <div className="px-4 py-2.5 flex items-center gap-3">
                    <span className="text-[11px] text-foreground/35 shrink-0">{t("export.boardLabel")}</span>
                    {isLoading ? (
                        <span className="text-[11px] text-foreground/30">{t("export.loading")}</span>
                    ) : targets.length === 0 ? (
                        <span className="text-[11px] text-foreground/30">{t("export.empty")}</span>
                    ) : (
                        <div className="flex gap-1.5 flex-wrap">
                            {targets.map((board) => (
                                <button
                                    key={board.id}
                                    type="button"
                                    onClick={() => setSelectedId(board.id)}
                                    className={cn(
                                        "px-2.5 py-1 rounded-md text-[11px] transition-colors border",
                                        selected?.id === board.id
                                            ? "bg-green-400/15 text-green-400 border-green-400/30"
                                            : "bg-foreground/5 text-foreground/45 border-transparent hover:bg-foreground/8 hover:text-foreground/60"
                                    )}
                                >
                                    {board.title}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <Separator />

                <CardFooter className="px-4 py-3 flex justify-end gap-2 min-h-[48px]">
                    <AnimatePresence mode="wait">
                        {isExporting ? (
                            <motion.div
                                key="exporting"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="flex items-center pr-1"
                            >
                                <ShinyText
                                    text={t("export.exporting")}
                                    speed={0.8}
                                    color="color-mix(in oklch, var(--foreground) 40%, transparent)"
                                    shineColor="color-mix(in oklch, var(--foreground) 90%, transparent)"
                                    className="text-xs"
                                />
                            </motion.div>
                        ) : (
                            <motion.div
                                key="actions"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="flex gap-2"
                            >
                                <Button variant="ghost" size="sm" onClick={onSkip} className="text-xs gap-1.5">
                                    <X className="w-3 h-3" />
                                    {t("export.skip")}
                                </Button>
                                <Button
                                    size="sm"
                                    onClick={handleConfirm}
                                    disabled={!selected}
                                    className="text-xs gap-1.5"
                                >
                                    <Check className="w-3 h-3" />
                                    {t("export.confirm")}
                                </Button>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </CardFooter>
            </Card>
        </motion.div>
    );
}