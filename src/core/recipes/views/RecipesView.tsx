"use client";

import { useState } from "react";
import { Plus, ChefHat } from "lucide-react";
import { motion } from "motion/react";
import { useRecipeStore } from "../stores/RecipeStore";
import { RecipeCard } from "../components/RecipeCard";
import { AddRecipeDialog } from "../components/AddRecipeDialog";
import { Header } from "@/components/nav/header";
import { MotionFooter } from "@/components/nav/MotionFooter";

export function RecipesView() {
    const recipes = useRecipeStore((s) => s.recipes);
    const setSelectedRecipe = useRecipeStore((s) => s.setSelectedRecipe);
    const [showAdd, setShowAdd] = useState(false);

    return (
        <div>
            <Header />
            <section className="relative min-h-[88vh] overflow-hidden">

                {/* Ambient orbs */}
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    <motion.div
                        className="absolute top-0 left-1/4 w-96 h-96 bg-green-500/[0.07] rounded-full filter blur-[140px]"
                        animate={{ opacity: [0.5, 1, 0.5] }}
                        transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
                    />
                    <motion.div
                        className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-500/6 rounded-full filter blur-[140px]"
                        animate={{ opacity: [1, 0.5, 1] }}
                        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
                    />
                    <motion.div
                        className="absolute top-1/4 right-1/3 w-64 h-64 bg-teal-500/5 rounded-full filter blur-[100px]"
                        animate={{ opacity: [0.6, 1, 0.6] }}
                        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
                    />
                </div>

                <div className="relative z-10 mx-auto flex w-full flex-col gap-6 p-6 md:w-5/6 lg:w-2/3">

                    {/* Header */}
                    <motion.div
                        className="flex items-center justify-between"
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, ease: "easeOut" }}
                    >
                        <h1 className="text-lg font-semibold text-foreground/90">Recipes</h1>

                        <motion.button
                            type="button"
                            onClick={() => setShowAdd(true)}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.97 }}
                            className="inline-flex items-center gap-2 rounded-lg bg-foreground px-3 py-1.5 text-sm font-medium text-background shadow-lg transition-opacity hover:opacity-90"
                        >
                            <Plus className="size-4" />
                            New Recipe
                        </motion.button>
                    </motion.div>

                    {/* Content */}
                    {recipes.length === 0 ? (
                        <motion.div
                            className="flex flex-col items-center justify-center gap-3 py-32 text-center"
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.15, duration: 0.4, ease: "easeOut" }}
                        >
                            <div className="flex size-12 items-center justify-center rounded-2xl border border-border bg-foreground/3">
                                <ChefHat className="size-5 text-foreground/30" strokeWidth={1.5} />
                            </div>
                            <p className="text-sm text-foreground/40">No recipes yet.</p>
                            <p className="text-xs text-foreground/25">Hit New Recipe to get started.</p>
                        </motion.div>
                    ) : (
                        <div className="flex flex-col gap-3">
                            {recipes.map((recipe, i) => (
                                <motion.div
                                    key={recipe.id}
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.06, duration: 0.4, ease: "easeOut" }}
                                >
                                    <RecipeCard
                                        recipe={recipe}
                                        onClick={(r) => setSelectedRecipe(r)}
                                    />
                                </motion.div>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            <div className="w-full border-t border-border/60" />
            <MotionFooter />

            <AddRecipeDialog open={showAdd} onOpenChange={setShowAdd} />
        </div>
    );
}