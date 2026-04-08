"use client";

import { useState } from "react";
import { useDragControls } from "motion/react";
import { GripVertical, Leaf, ShoppingCart, Refrigerator, ShoppingBag, Scale } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { ItemList, type FilterDef, type SortDef } from "@/components/ItemList";

// ─── Type ─────────────────────────────────────────────────────────────────────

export interface Ingredient {
    id: string;
    name: string;
    inFridge: boolean;
    /** € price, null = being fetched */
    price: number | null;
    /** 1–5 */
    sustainability: number;
    quantity: string;
}

// ─── Sample data ──────────────────────────────────────────────────────────────

const INITIAL_INGREDIENTS: Ingredient[] = [
    { id: "1", name: "Tomatoes",  inFridge: false, price: 1.29, sustainability: 4, quantity: "400 g"    },
    { id: "2", name: "Butter",    inFridge: true,  price: 2.49, sustainability: 2, quantity: "50 g"     },
    { id: "3", name: "Olive oil", inFridge: false, price: 6.99, sustainability: 3, quantity: "2 tbsp"   },
    { id: "4", name: "Garlic",    inFridge: true,  price: 0.49, sustainability: 5, quantity: "3 cloves" },
    { id: "5", name: "Pecorino",  inFridge: false, price: null, sustainability: 3, quantity: "60 g"     },
];

// ─── Filter / sort config ─────────────────────────────────────────────────────

const FILTERS: FilterDef<Ingredient>[] = [
    {
        key: "availability",
        label: "Availability",
        predicate: (i) => i.inFridge,
    },
];

const SORTS: SortDef<Ingredient>[] = [
    {
        key: "price",
        label: "Price",
        comparator: (a, b) => {
            if (a.price === null) return 1;
            if (b.price === null) return -1;
            return a.price - b.price;
        },
    },
    {
        key: "eco-rating",
        label: "Eco Rating",
        comparator: (a, b) => a.sustainability - b.sustainability,
    },
];

// ─── Data tags ────────────────────────────────────────────────────────────────

function QuantityTag({ quantity }: { quantity: string }) {
    return (
        <span
            data-tag="quantity"
            className="inline-flex items-center gap-1 rounded-full bg-[#EAD5BA] px-2.5 py-0.5 text-xs font-medium text-[#5C3317] dark:bg-[#5C3317]/50 dark:text-[#EAD5BA]"
        >
            <Scale className="size-3" strokeWidth={1.5} />
            {quantity}
        </span>
    );
}

function AvailabilityTag({ inFridge }: { inFridge: boolean }) {
    return (
        <span
            data-tag="availability"
            className="inline-flex items-center gap-1 rounded-full bg-[#C4A07A] px-2.5 py-0.5 text-xs font-medium text-[#3D1F08] dark:bg-[#3D1F08]/60 dark:text-[#C4A07A]"
        >
            {inFridge
                ? <Refrigerator className="size-3" strokeWidth={1.5} />
                : <ShoppingBag className="size-3" strokeWidth={1.5} />
            }
            {inFridge ? "In fridge" : "Need to buy"}
        </span>
    );
}

function PriceTag({ price }: { price: number | null }) {
    return (
        <span
            data-tag="price"
            className="inline-flex items-center gap-1 rounded-full bg-[#C5D9A8] px-2.5 py-0.5 text-xs font-medium text-[#2D5016] dark:bg-[#2D5016]/50 dark:text-[#C5D9A8]"
        >
            <ShoppingCart className="size-3" strokeWidth={1.5} />
            {price === null ? <span className="animate-pulse">fetching…</span> : `€${price.toFixed(2)}`}
        </span>
    );
}

function SustainabilityTag({ rating }: { rating: number }) {
    return (
        <span
            data-tag="sustainability"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#8DB870] px-2.5 py-0.5 text-xs font-medium text-[#1A3A0A] dark:bg-[#1A3A0A]/60 dark:text-[#8DB870]"
        >
            <Leaf className="size-3" strokeWidth={1.5} />
            <span className="flex gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                    <span
                        key={i}
                        className={cn(
                            "inline-block size-1.5 rounded-full",
                            i < rating ? "bg-[#1A3A0A] dark:bg-[#8DB870]" : "bg-[#1A3A0A]/20 dark:bg-[#8DB870]/30"
                        )}
                    />
                ))}
            </span>
        </span>
    );
}

// ─── Row ──────────────────────────────────────────────────────────────────────

function IngredientRow({
    ingredient,
    controls,
    onToggleFridge,
}: {
    ingredient: Ingredient;
    controls: ReturnType<typeof useDragControls>;
    onToggleFridge: (id: string) => void;
}) {
    return (
        <div
            className={cn(
                "flex items-start gap-3 rounded-lg px-3 py-3 transition-colors",
                ingredient.inFridge ? "bg-muted/60" : "hover:bg-accent/30"
            )}
        >
            <div
                className="mt-0.5 shrink-0 cursor-grab active:cursor-grabbing touch-none"
                onPointerDown={(e) => controls.start(e)}
            >
                <GripVertical className="size-4 text-muted-foreground/40" strokeWidth={1.5} />
            </div>

            <Checkbox
                className="mt-0.5 shrink-0"
                checked={ingredient.inFridge}
                onCheckedChange={() => onToggleFridge(ingredient.id)}
            />

            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span
                    className={cn(
                        "text-sm font-medium leading-snug",
                        ingredient.inFridge && "line-through text-muted-foreground"
                    )}
                >
                    {ingredient.name}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                    <QuantityTag quantity={ingredient.quantity} />
                    <AvailabilityTag inFridge={ingredient.inFridge} />
                    <PriceTag price={ingredient.price} />
                    <SustainabilityTag rating={ingredient.sustainability} />
                </div>
            </div>
        </div>
    );
}

// ─── IngredientsList ──────────────────────────────────────────────────────────

export function IngredientsList() {
    const [ingredients, setIngredients] = useState<Ingredient[]>(INITIAL_INGREDIENTS);

    const toggleFridge = (id: string) =>
        setIngredients((prev) => prev.map((i) => (i.id === id ? { ...i, inFridge: !i.inFridge } : i)));

    return (
        <ItemList
            items={ingredients}
            onReorder={setIngredients}
            renderItem={(ingredient, controls) => (
                <IngredientRow
                    ingredient={ingredient}
                    controls={controls}
                    onToggleFridge={toggleFridge}
                />
            )}
            searchFn={(i, q) => i.name.toLowerCase().includes(q.toLowerCase())}
            searchPlaceholder="Search ingredients…"
            filters={FILTERS}
            sorts={SORTS}
            emptyMessage="No ingredients match your filter."
        />
    );
}