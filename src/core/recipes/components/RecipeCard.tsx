"use client";

import { Clock, Users, Tag, UtensilsCrossed } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { Recipe } from "../stores/RecipeStore";

function MetaTag({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
    return (
        <span className="inline-flex items-center gap-1 rounded-full bg-foreground/6 px-2.5 py-0.5 text-xs text-foreground/50">
            <Icon className="size-3" strokeWidth={1.5} />
            {label}
        </span>
    );
}

interface RecipeCardProps {
    recipe: Recipe;
    onClick?: (recipe: Recipe) => void;
    className?: string;
}

export function RecipeCard({ recipe, onClick, className }: RecipeCardProps) {
    const totalTime =
        (recipe.prepTimeMinutes ?? 0) + (recipe.cookTimeMinutes ?? 0) || null;

    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            whileHover={onClick ? { scale: 1.01 } : undefined}
            whileTap={onClick ? { scale: 0.99 } : undefined}
            onClick={() => onClick?.(recipe)}
            className={cn(
                "group relative flex flex-col gap-3 rounded-2xl border border-border",
                "bg-foreground/2 backdrop-blur-sm px-5 py-4 shadow-2xl",
                "transition-colors duration-300",
                onClick && "cursor-pointer hover:border-foreground/20 hover:bg-foreground/4",
                className
            )}
        >
            {/* Lime gradient overlay on hover */}
            {onClick && (
                <div className="absolute inset-0 rounded-2xl bg-linear-to-br from-lime-500/10 to-green-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
            )}

            {/* Title + ingredient count */}
            <div className="relative flex items-start justify-between gap-3">
                <span className="text-sm font-semibold leading-snug text-foreground/90">
                    {recipe.title}
                </span>
                <span className="shrink-0 inline-flex items-center gap-1 text-xs text-foreground/45">
                    <UtensilsCrossed className="size-3" strokeWidth={1.5} />
                    {recipe.ingredients.length} ingredient{recipe.ingredients.length !== 1 ? "s" : ""}
                </span>
            </div>

            {/* Description */}
            {recipe.description && (
                <p className="relative text-xs text-foreground/45 line-clamp-2 leading-relaxed">
                    {recipe.description}
                </p>
            )}

            {/* Meta tags */}
            <div className="relative flex flex-wrap items-center gap-1.5">
                {totalTime !== null && (
                    <MetaTag icon={Clock} label={`${totalTime} min`} />
                )}
                {recipe.servings !== null && (
                    <MetaTag icon={Users} label={`${recipe.servings} servings`} />
                )}
                {recipe.tags.map((tag) => (
                    <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full bg-[#EAD5BA] px-2.5 py-0.5 text-xs font-medium text-[#5C3317] dark:bg-[#5C3317]/50 dark:text-[#EAD5BA]"
                    >
                        <Tag className="size-3" strokeWidth={1.5} />
                        {tag}
                    </span>
                ))}
            </div>
        </motion.div>
    );
}