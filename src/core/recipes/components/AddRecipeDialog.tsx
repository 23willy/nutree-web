"use client";

import { useState, type KeyboardEvent } from "react";
import { z } from "zod";
import { X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { useZodForm } from "@/hooks/useZodForm";
import { useAddRecipe } from "../hooks/useAddRecipe";
import { RecipeIngredientPicker } from "./RecipeIngredientPicker";

// ─── Schema ───────────────────────────────────────────────────────────────────

const RecipeSchema = z.object({
    title: z.string().min(1, "Title is required"),
    description: z.string().optional(),
    tags: z.array(z.string()).min(1, "Add at least one tag"),
    ingredients: z.array(z.object({
        ingredientId: z.string(),
        quantity: z.number().positive(),
        unit: z.string().min(1),
    })).min(2, "Add at least two ingredients"),
});

const FIELDS = ["title", "description", "tags", "ingredients"] as const;

// ─── Component ────────────────────────────────────────────────────────────────

interface AddRecipeDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function AddRecipeDialog({ open, onOpenChange }: AddRecipeDialogProps) {
    const addRecipe = useAddRecipe();
    const [tagInput, setTagInput] = useState("");

    const form = useZodForm(RecipeSchema, {
        title: "",
        description: "",
        tags: [],
        ingredients: [],
    });

    const tags        = form.watch("tags");
    const ingredients = form.watch("ingredients");

    const reset = () => {
        form.reset();
        setTagInput("");
    };

    const handleClose = () => {
        reset();
        onOpenChange(false);
    };

    // ─── Tags ──────────────────────────────────────────────────────────────────

    const addTag = (raw: string) => {
        const cleaned = raw.trim();
        if (!cleaned || tags.includes(cleaned)) return;
        form.setValue("tags", [...tags, cleaned], { shouldValidate: true });
    };

    const removeTag = (tag: string) =>
        form.setValue("tags", tags.filter((t) => t !== tag), { shouldValidate: true });

    const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            addTag(tagInput);
            setTagInput("");
        }
    };

    // ─── Ingredients ───────────────────────────────────────────────────────────

    const addIngredient = (ingredientId: string, quantity: number, unit: string) => {
        if (ingredients.some((i) => i.ingredientId === ingredientId)) return;
        form.setValue("ingredients", [...ingredients, { ingredientId, quantity, unit }], { shouldValidate: true });
    };

    const removeIngredient = (ingredientId: string) =>
        form.setValue(
            "ingredients",
            ingredients.filter((i) => i.ingredientId !== ingredientId),
            { shouldValidate: true }
        );

    // ─── Submit ────────────────────────────────────────────────────────────────

    const handleSubmit = form.handleSubmit((data) => {
        addRecipe({
            title: data.title,
            description: data.description ?? null,
            imageUrl: null,
            ingredients: data.ingredients,
            popularityRank: 0,
            prepTimeMinutes: null,
            cookTimeMinutes: null,
            servings: null,
            tags: data.tags,
        });
        handleClose();
    });

    return (
        <Dialog open={open} onOpenChange={(v) => { if (!v) handleClose(); }}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg bg-background/80 backdrop-blur-2xl border-border/60 rounded-2xl shadow-2xl">
                <DialogHeader>
                    <DialogTitle className="text-foreground/90">New Recipe</DialogTitle>
                </DialogHeader>

                <div className="flex flex-col gap-5">
                    <AnimatePresence>
                        {FIELDS.map((_, i) => (
                            <motion.div
                                key={i}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: i * 0.05, duration: 0.3, ease: "easeOut" }}
                            >
                                {i === 0 && (
                                    <Field>
                                        <FieldLabel htmlFor="recipe-title" className="text-foreground/60">Title</FieldLabel>
                                        <Input
                                            id="recipe-title"
                                            placeholder="e.g. Spaghetti Carbonara"
                                            className="bg-foreground/3 border-foreground/10 placeholder:text-foreground/25"
                                            {...form.register("title")}
                                        />
                                        <FieldError errors={[form.formState.errors.title]} />
                                    </Field>
                                )}
                                {i === 1 && (
                                    <Field>
                                        <FieldLabel htmlFor="recipe-description" className="text-foreground/60">
                                            Description{" "}
                                            <span className="font-normal text-foreground/30">(optional)</span>
                                        </FieldLabel>
                                        <textarea
                                            id="recipe-description"
                                            placeholder="Short description…"
                                            rows={2}
                                            className="w-full resize-none rounded-md border border-foreground/10 bg-foreground/3 px-3 py-2 text-sm outline-none placeholder:text-foreground/25 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 transition-[color,box-shadow]"
                                            {...form.register("description")}
                                        />
                                    </Field>
                                )}
                                {i === 2 && (
                                    <Field>
                                        <FieldLabel className="text-foreground/60">Tags</FieldLabel>
                                        <div className="flex min-h-9 flex-wrap gap-1.5 rounded-md border border-foreground/10 bg-foreground/3 px-3 py-2 transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
                                            {tags.map((tag) => (
                                                <span
                                                    key={tag}
                                                    className="inline-flex items-center gap-1 rounded-full bg-[#EAD5BA] px-2 py-0.5 text-xs font-medium text-[#5C3317] dark:bg-[#5C3317]/50 dark:text-[#EAD5BA]"
                                                >
                                                    {tag}
                                                    <button
                                                        type="button"
                                                        onClick={() => removeTag(tag)}
                                                        className="hover:opacity-70 transition-opacity"
                                                    >
                                                        <X className="size-2.5" />
                                                    </button>
                                                </span>
                                            ))}
                                            <input
                                                value={tagInput}
                                                onChange={(e) => setTagInput(e.target.value)}
                                                onKeyDown={handleTagKeyDown}
                                                placeholder={tags.length === 0 ? "Type and press Enter…" : ""}
                                                className="min-w-20 flex-1 bg-transparent text-sm outline-none placeholder:text-foreground/25"
                                            />
                                        </div>
                                        <FieldError errors={[form.formState.errors.tags]} />
                                    </Field>
                                )}
                                {i === 3 && (
                                    <Field>
                                        <FieldLabel className="text-foreground/60">Ingredients</FieldLabel>
                                        <RecipeIngredientPicker
                                            draftIngredients={ingredients}
                                            onAdd={addIngredient}
                                            onRemove={removeIngredient}
                                        />
                                        <FieldError errors={[form.formState.errors.ingredients]} />
                                    </Field>
                                )}
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>

                <DialogFooter>
                    <motion.button
                        type="button"
                        onClick={handleClose}
                        whileTap={{ scale: 0.97 }}
                        className="inline-flex items-center justify-center rounded-lg border border-border/60 bg-foreground/3 px-4 py-2 text-sm font-medium text-foreground/60 hover:bg-foreground/[0.07] transition-colors"
                    >
                        Cancel
                    </motion.button>
                    <motion.button
                        type="button"
                        onClick={handleSubmit}
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.97 }}
                        className="inline-flex items-center justify-center rounded-lg bg-foreground px-4 py-2 text-sm font-medium text-background shadow-lg hover:opacity-90 transition-opacity"
                    >
                        Create Recipe
                    </motion.button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}