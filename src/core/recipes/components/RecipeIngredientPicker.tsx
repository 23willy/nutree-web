"use client";

import { useState } from "react";
import { Search, Plus, X } from "lucide-react";
import { useIngredientsStore } from "@/core/ingredients/stores/IngredientsStore";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { motion } from "framer-motion";
import type { RecipeIngredient } from "../stores/RecipeStore";

const UNITS = ["g", "kg", "ml", "l", "tsp", "tbsp", "cup", "piece", "clove", "pinch", "bunch"];

interface RecipeIngredientPickerProps {
    draftIngredients: RecipeIngredient[];
    onAdd: (ingredientId: string, quantity: number, unit: string) => void;
    onRemove: (ingredientId: string) => void;
}

export function RecipeIngredientPicker({
    draftIngredients,
    onAdd,
    onRemove,
}: RecipeIngredientPickerProps) {
    const ingredients = useIngredientsStore((s) => s.ingredients);

    const [search, setSearch]         = useState("");
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [quantity, setQuantity]     = useState("1");
    const [unit, setUnit]             = useState("g");
    const [open, setOpen]             = useState(false);

    const alreadyAdded = new Set(draftIngredients.map((i) => i.ingredientId));

    const filtered = ingredients.filter(
        (i) => !alreadyAdded.has(i.id) && i.name.toLowerCase().includes(search.toLowerCase())
    );

    const ingredientName = (id: string) =>
        ingredients.find((i) => i.id === id)?.name ?? id;

    const selectIngredient = (id: string) => {
        const ing = ingredients.find((i) => i.id === id);
        if (!ing) return;
        setSelectedId(id);
        setSearch(ing.name);
        setUnit(ing.defaultUnit ?? "g");
        setOpen(false);
    };

    const handleAdd = () => {
        if (!selectedId) return;
        const q = parseFloat(quantity);
        if (isNaN(q) || q <= 0) return;
        onAdd(selectedId, q, unit);
        setSelectedId(null);
        setSearch("");
        setQuantity("1");
        setUnit("g");
    };

    return (
        <div className="flex flex-col gap-3">
            {/* Search */}
            <div className="relative">
                <Search
                    className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-foreground/30 pointer-events-none"
                    strokeWidth={1.5}
                />
                <Input
                    value={search}
                    placeholder="Search ingredients…"
                    className="pl-9 bg-foreground/3 border-foreground/10 placeholder:text-foreground/25"
                    onChange={(e) => {
                        setSearch(e.target.value);
                        setSelectedId(null);
                        setOpen(true);
                    }}
                    onFocus={() => setOpen(true)}
                    onBlur={() => setTimeout(() => setOpen(false), 150)}
                />

                {/* Dropdown */}
                {open && search && (
                    <div className="absolute top-full left-0 right-0 z-20 mt-1 max-h-44 overflow-y-auto rounded-xl border border-border/60 bg-background/90 backdrop-blur-xl shadow-2xl">
                        {filtered.length === 0 ? (
                            <p className="px-3 py-4 text-center text-sm text-foreground/40">
                                No ingredients found.
                            </p>
                        ) : (
                            filtered.map((ing) => (
                                <button
                                    key={ing.id}
                                    type="button"
                                    onMouseDown={() => selectIngredient(ing.id)}
                                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-foreground/80 hover:bg-foreground/[0.05] text-left transition-colors"
                                >
                                    <span className="flex-1">{ing.name}</span>
                                    {ing.defaultUnit && (
                                        <span className="text-xs text-foreground/30">
                                            {ing.defaultUnit}
                                        </span>
                                    )}
                                </button>
                            ))
                        )}
                    </div>
                )}
            </div>

            {/* Qty + unit + add row */}
            {selectedId && (
                <motion.div
                    className="flex items-center gap-2"
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                >
                    <Input
                        type="number"
                        min={0.01}
                        step={0.01}
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        className="w-24 bg-foreground/3 border-foreground/10"
                        placeholder="Qty"
                    />
                    <Select value={unit} onValueChange={setUnit}>
                        <SelectTrigger className="w-28 bg-foreground/3 border-foreground/10">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {UNITS.map((u) => (
                                <SelectItem key={u} value={u}>{u}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <motion.button
                        type="button"
                        onClick={handleAdd}
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.97 }}
                        className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3 py-1.5 text-sm font-medium text-background shadow transition-opacity hover:opacity-90"
                    >
                        <Plus className="size-3.5" />
                        Add
                    </motion.button>
                </motion.div>
            )}

            {/* Draft ingredient list */}
            {draftIngredients.length > 0 && (
                <div className="flex flex-col divide-y divide-border/40 rounded-xl border border-border/50 bg-foreground/[0.02]">
                    {draftIngredients.map((i) => (
                        <div
                            key={i.ingredientId}
                            className="flex items-center gap-2 px-3 py-2 text-sm"
                        >
                            <span className="flex-1 font-medium text-foreground/80">
                                {ingredientName(i.ingredientId)}
                            </span>
                            <span className="text-xs text-foreground/35">
                                {i.quantity} {i.unit}
                            </span>
                            <button
                                type="button"
                                onClick={() => onRemove(i.ingredientId)}
                                className="ml-1 rounded-full p-0.5 text-foreground/30 hover:bg-destructive/10 hover:text-destructive transition-colors"
                            >
                                <X className="size-3.5" />
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}