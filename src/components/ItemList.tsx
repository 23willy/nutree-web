"use client";

import React, { useState } from "react";
import { Reorder, useDragControls } from "motion/react";
import { Search, ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Public config types ───────────────────────────────────────────────────────

export interface FilterDef<T> {
    key: string;
    label: string;
    /** Return true to keep the item */
    predicate: (item: T) => boolean;
}

export interface SortDef<T> {
    key: string;
    label: string;
    /** Ascending comparator — descending inverts the result */
    comparator: (a: T, b: T) => number;
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface ItemListProps<T extends { id: string }> {
    items: T[];
    onReorder: (items: T[]) => void;
    renderItem: (item: T, controls: ReturnType<typeof useDragControls>) => React.ReactNode;
    /** Provide to enable the search bar */
    searchFn?: (item: T, query: string) => boolean;
    searchPlaceholder?: string;
    /** Provide to show filter toggle buttons */
    filters?: FilterDef<T>[];
    /** Provide to show sort buttons (asc → desc → off cycle) */
    sorts?: SortDef<T>[];
    emptyMessage?: string;
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

type SortDir = "asc" | "desc";

function nextSortDir(dir: SortDir): SortDir | null {
    return dir === "asc" ? "desc" : null;
}

function SortButton({ label, dir, onClick }: { label: string; dir: SortDir | null; onClick: () => void }) {
    const Icon = dir === "asc" ? ArrowUp : dir === "desc" ? ArrowDown : ArrowUpDown;
    return (
        <button
            onClick={onClick}
            className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs transition-colors",
                dir !== null
                    ? "border-foreground/40 bg-foreground/5 text-foreground font-medium"
                    : "border-border bg-background text-foreground/70 hover:border-foreground/30 hover:text-foreground"
            )}
        >
            <Icon className="size-3" strokeWidth={2} />
            {label}
        </button>
    );
}

// Creates drag controls so renderItem can wire up a drag handle,
// but wraps in a plain div — used when reordering is disabled.
function StaticRow<T extends { id: string }>({
    item,
    renderItem,
}: {
    item: T;
    renderItem: (item: T, controls: ReturnType<typeof useDragControls>) => React.ReactNode;
}) {
    const controls = useDragControls();
    return <div>{renderItem(item, controls)}</div>;
}

function DraggableRow<T extends { id: string }>({
    item,
    renderItem,
}: {
    item: T;
    renderItem: (item: T, controls: ReturnType<typeof useDragControls>) => React.ReactNode;
}) {
    const controls = useDragControls();
    return (
        <Reorder.Item
            value={item}
            dragListener={false}
            dragControls={controls}
            className="list-none"
            whileDrag={{ scale: 1.01, boxShadow: "0 4px 16px rgba(0,0,0,0.08)" }}
        >
            {renderItem(item, controls)}
        </Reorder.Item>
    );
}

// ─── ItemList ─────────────────────────────────────────────────────────────────

export function ItemList<T extends { id: string }>({
    items,
    onReorder,
    renderItem,
    searchFn,
    searchPlaceholder = "Search…",
    filters,
    sorts,
    emptyMessage = "No items match your filter.",
}: ItemListProps<T>) {
    const [search, setSearch]               = useState("");
    const [activeFilters, setActiveFilters] = useState<string[]>([]);
    const [sortKey, setSortKey]             = useState<string | null>(null);
    const [sortDir, setSortDir]             = useState<SortDir>("asc");

    const isActive = search !== "" || activeFilters.length > 0 || sortKey !== null;

    // Derive visible items
    let visible = items;
    if (isActive) {
        visible = items.filter((item) => {
            if (searchFn && search && !searchFn(item, search)) return false;
            for (const f of filters ?? []) {
                if (activeFilters.includes(f.key) && !f.predicate(item)) return false;
            }
            return true;
        });

        if (sortKey) {
            const def = sorts?.find((s) => s.key === sortKey);
            if (def) {
                visible = [...visible].sort((a, b) =>
                    sortDir === "asc" ? def.comparator(a, b) : -def.comparator(a, b)
                );
            }
        }
    }

    const toggleFilter = (key: string) =>
        setActiveFilters((prev) => prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]);

    const cycleSort = (key: string) => {
        if (sortKey !== key) {
            setSortKey(key);
            setSortDir("asc");
        } else {
            const next = nextSortDir(sortDir);
            if (next === null) { setSortKey(null); setSortDir("asc"); }
            else setSortDir(next);
        }
    };

    const hasControls = searchFn || (filters && filters.length > 0) || (sorts && sorts.length > 0);

    return (
        <div className="flex flex-col gap-4">
            {/* Search */}
            {searchFn && (
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" strokeWidth={1.5} />
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder={searchPlaceholder}
                        className="w-full rounded-md border border-input bg-background py-2 pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-2 focus:ring-ring/20 transition-shadow"
                    />
                </div>
            )}

            {/* Filters + sorts */}
            {hasControls && (
                <div className="flex flex-wrap items-center gap-2">
                    {filters && filters.length > 0 && (
                        <>
                            <span className="shrink-0 text-xs text-muted-foreground">Filter:</span>
                            {filters.map((f) => (
                                <button
                                    key={f.key}
                                    onClick={() => toggleFilter(f.key)}
                                    className={cn(
                                        "rounded-full border px-2.5 py-0.5 text-xs transition-colors",
                                        activeFilters.includes(f.key)
                                            ? "border-foreground/40 bg-foreground/5 text-foreground font-medium"
                                            : "border-border bg-background text-foreground/70 hover:border-foreground/30 hover:text-foreground"
                                    )}
                                >
                                    {f.label}
                                </button>
                            ))}
                        </>
                    )}

                    {sorts && sorts.length > 0 && (
                        <>
                            <span className={cn("shrink-0 text-xs text-muted-foreground", filters && filters.length > 0 && "ml-2")}>
                                Sort:
                            </span>
                            {sorts.map((s) => (
                                <SortButton
                                    key={s.key}
                                    label={s.label}
                                    dir={sortKey === s.key ? sortDir : null}
                                    onClick={() => cycleSort(s.key)}
                                />
                            ))}
                        </>
                    )}
                </div>
            )}

            {/* List */}
            <div className="flex flex-col">
                {isActive ? (
                    <div className="flex flex-col">
                        {visible.map((item) => (
                            <StaticRow key={item.id} item={item} renderItem={renderItem} />
                        ))}
                    </div>
                ) : (
                    <Reorder.Group axis="y" values={items} onReorder={onReorder} className="flex flex-col p-0">
                        {items.map((item) => (
                            <DraggableRow key={item.id} item={item} renderItem={renderItem} />
                        ))}
                    </Reorder.Group>
                )}

                {isActive && visible.length === 0 && (
                    <p className="py-6 text-center text-sm text-muted-foreground">{emptyMessage}</p>
                )}
            </div>
        </div>
    );
}