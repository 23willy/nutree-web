"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, Loader2, Package, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Header } from "@/components/nav/header";
import MapView from "@/core/maps/views/MapView";
import { useMapStore } from "@/core/maps/stores/MapStore";
import { SUPERMARKET_BRANDS } from "@/core/maps/types/SuperMarket";
import { useSettingsStore } from "@/settings/stores/SettingsStore";
import { flattenOffers, type FlatOffer } from "@/core/maps/types/Offer";
import { BOARDS, type Board } from "@/data/boards";
import { writePendingImport } from "@/lib/liveblocksImport";
import type { ParsedRecipe } from "@/lib/recipeExport";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import offersData from "@/data/maps/offers.json";

// ─── Helpers ───────────────────────────────────────────────────────────────────

function getDaysLeft(validUntil: string | undefined): number | null {
    if (!validUntil) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const end = new Date(validUntil);
    end.setHours(0, 0, 0, 0);
    return Math.round((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function ValidityLabel({ validUntil, isGerman }: { validUntil?: string; isGerman: boolean }) {
    const days = getDaysLeft(validUntil);
    if (days === null) return null;

    if (days < 0) {
        return <span className="flex items-center gap-1 text-[10px] text-foreground/25"><Clock className="h-2.5 w-2.5" />{isGerman ? "Abgelaufen" : "Expired"}</span>;
    }
    if (days === 0) {
        return <span className="flex items-center gap-1 text-[10px] font-medium text-red-500"><Clock className="h-2.5 w-2.5" />{isGerman ? "Heute" : "Today"}</span>;
    }
    if (days <= 3) {
        return (
            <span className="flex items-center gap-1 text-[10px] font-medium text-amber-500">
                <Clock className="h-2.5 w-2.5" />
                {isGerman ? `noch ${days} Tag${days === 1 ? "" : "e"}` : `${days} day${days === 1 ? "" : "s"} left`}
            </span>
        );
    }
    return (
        <span className="flex items-center gap-1 text-[10px] text-foreground/35">
            <Clock className="h-2.5 w-2.5" />
            {isGerman ? `noch ${days} Tage` : `${days} days left`}
        </span>
    );
}

// ─── Add to board button ───────────────────────────────────────────────────────

function AddToBoardButton({ offer, language }: { offer: FlatOffer; language: string }) {
    const [loadingSlug, setLoadingSlug] = useState<string | null>(null);
    const router = useRouter();
    const isGerman = language === "German";
    const brand = SUPERMARKET_BRANDS.find((b) => b.id === offer.supermarket);
    const name = isGerman ? offer.product.names.de : offer.product.names.en;
    const price = (offer.product.price / 100).toFixed(2).replace(".", ",");
    const today = new Date().toLocaleDateString("de-DE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });

    const handleAdd = async (board: Board) => {
        setLoadingSlug(board.slug);
        try {
            const recipe: ParsedRecipe = {
                recipeTitle: `${brand?.label ?? offer.supermarket} · ${today}`,
                ingredients: [
                    {
                        name,
                        amount: price,
                        unit: "€",
                        extra: offer.product.quantity_str,
                    },
                ],
            };
            await writePendingImport(`nutree:board:${board.slug}`, recipe);
            toast.success(`Zu „${board.title}" hinzugefügt`, {
                action: {
                    label: "Board öffnen →",
                    onClick: () => router.push(`/board?room=${board.slug}`),
                },
            });
        } catch {
            toast.error(isGerman ? "Fehler beim Hinzufügen" : "Failed to add to board");
        } finally {
            setLoadingSlug(null);
        }
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    className="p-1.5 rounded-md border border-border/40 hover:bg-foreground/5 text-foreground/35 hover:text-foreground/70 transition-colors"
                    aria-label="Add to board"
                >
                    {loadingSlug ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                        <Plus className="h-3.5 w-3.5" />
                    )}
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
                {BOARDS.map((board) => (
                    <DropdownMenuItem
                        key={board.slug}
                        disabled={loadingSlug === board.slug}
                        onClick={() => handleAdd(board)}
                    >
                        {board.title}
                    </DropdownMenuItem>
                ))}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

// ─── Offer card ────────────────────────────────────────────────────────────────

function OfferCard({ offer, language }: { offer: FlatOffer; language: string }) {
    const isGerman = language === "German";
    const name = isGerman ? offer.product.names.de : offer.product.names.en;
    const price = (offer.product.price / 100).toFixed(2);
    const originalPrice = offer.product.original_price
        ? (offer.product.original_price / 100).toFixed(2)
        : null;
    const discount = offer.product.original_price
        ? Math.round((1 - offer.product.price / offer.product.original_price) * 100)
        : null;
    const brand = SUPERMARKET_BRANDS.find((b) => b.id === offer.supermarket);
    const tags = offer.product.tags ?? [];

    return (
        <div className="px-4 py-3.5 border-b border-border/30 last:border-0 hover:bg-foreground/2 transition-colors">
            {/* Brand + tags */}
            <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[10px] uppercase tracking-widest text-foreground/35 font-medium">
                    {brand?.label}
                </span>
                {tags.length > 0 && (
                    <div className="flex items-center gap-1 flex-wrap justify-end">
                        {tags.map((tag) => (
                            <span
                                key={tag}
                                className="text-[9px] px-1.5 py-0.5 rounded-full border border-border/40 text-foreground/45 bg-foreground/[0.03] leading-none"
                            >
                                {tag}
                            </span>
                        ))}
                    </div>
                )}
            </div>

            {/* Name */}
            <p className="text-sm font-semibold text-foreground/90 leading-snug">{name}</p>

            {/* Quantity */}
            <p className="text-xs text-foreground/40 mt-1 mb-2">
                {offer.product.quantity_str}
                {offer.product.price_per_measure_unit
                    ? ` · ${offer.product.price_per_measure_unit}`
                    : ""}
            </p>

            {/* Validity + price + add */}
            <div className="flex items-center justify-between gap-2">
                <ValidityLabel validUntil={offer.product.valid_until} isGerman={isGerman} />

                <div className="flex items-center gap-4">
                    {originalPrice && (
                        <span className="text-[11px] text-foreground/30 line-through leading-none">
                            {originalPrice.replace(".", ",")} €
                        </span>
                    )}
                    <span
                        className={cn(
                            "text-sm font-semibold leading-none",
                            discount ? "text-green-500" : "text-foreground/90"
                        )}
                    >
                        {price.replace(".", ",")} €
                    </span>
                    <AddToBoardButton offer={offer} language={language} />
                </div>
            </div>
        </div>
    );
}

// ─── Offers feed ───────────────────────────────────────────────────────────────

function OffersFeed({ activeBrands, searchQuery }: { activeBrands: string[]; searchQuery: string }) {
    const { selectedLanguage } = useSettingsStore();
    const allOffers = flattenOffers(offersData, activeBrands);
    const offers = searchQuery.trim()
        ? allOffers.filter((o) => {
              const q = searchQuery.toLowerCase();
              return (
                  o.product.names.de.toLowerCase().includes(q) ||
                  o.product.names.en.toLowerCase().includes(q) ||
                  o.product.entity_name.toLowerCase().includes(q)
              );
          })
        : allOffers;
    const activeLabel =
        activeBrands.length === 1
            ? SUPERMARKET_BRANDS.find((b) => b.id === activeBrands[0])?.label
            : null;

    return (
        <div className="flex flex-col h-full">
            <div className="px-4 py-3 border-b border-border/30 shrink-0">
                <p className="text-xs text-foreground/40">
                    <span className="font-medium text-foreground/70">{offers.length}</span>
                    {activeLabel ? ` Angebote · ${activeLabel}` : " Angebote"}
                </p>
            </div>

            <div className="flex-1 overflow-y-auto">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeBrands.join(",") + searchQuery}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.15 }}
                    >
                        {offers.length > 0 ? (
                            offers.map((offer) => (
                                <OfferCard
                                    key={offer.id}
                                    offer={offer}
                                    language={selectedLanguage}
                                />
                            ))
                        ) : (
                            <div className="flex flex-col items-center justify-center gap-2 py-16 text-center px-6">
                                <Package className="h-8 w-8 text-foreground/20" />
                                <p className="text-sm text-foreground/40">Keine Angebote gefunden</p>
                            </div>
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>
    );
}

// ─── Brand filter bar ──────────────────────────────────────────────────────────

function BrandFilterBar({
    activeBrands,
    onToggle,
    searchQuery,
    onSearchChange,
}: {
    activeBrands: string[];
    onToggle: (id: string) => void;
    searchQuery: string;
    onSearchChange: (q: string) => void;
}) {
    return (
        <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-border/40 bg-background/70 backdrop-blur-xl shrink-0">
            <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide flex-1 min-w-0">
                <button
                    onClick={() => onToggle("all")}
                    className={cn(
                        "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none shrink-0",
                        activeBrands.length === 0
                            ? "bg-foreground/6 text-foreground/70"
                            : "text-foreground/40 hover:text-foreground/65"
                    )}
                >
                    All
                </button>
                {SUPERMARKET_BRANDS.map((brand) => {
                    const isActive = activeBrands.includes(brand.id);
                    return (
                        <button
                            key={brand.id}
                            onClick={() => onToggle(brand.id)}
                            className={cn(
                                "rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none shrink-0",
                                isActive
                                    ? "bg-foreground/6 text-foreground/70"
                                    : "text-foreground/40 hover:text-foreground/65"
                            )}
                        >
                            {brand.label}
                        </button>
                    );
                })}
            </div>

            {/* Search */}
            <div className="relative shrink-0">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-foreground/30 pointer-events-none" />
                <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Suchen…"
                    className="h-7 w-36 rounded-full border border-border/40 bg-foreground/[0.03] pl-7 pr-3 text-xs text-foreground/70 placeholder:text-foreground/30 focus:outline-none focus:border-border/70 transition-colors"
                />
            </div>
        </div>
    );
}

// ─── Shell ─────────────────────────────────────────────────────────────────────

export function MapShell() {
    const { activeFilters, setActiveFilters } = useMapStore();
    const activeBrands = activeFilters.brands ?? [];
    const [searchQuery, setSearchQuery] = useState("");

    const handleToggle = (id: string) => {
        if (id === "all" || activeBrands.includes(id)) {
            setActiveFilters({ brands: [] });
        } else {
            setActiveFilters({ brands: [id] });
        }
    };

    return (
        <div className="relative h-svh overflow-hidden">
            {/* Map + sidebar fill full height */}
            <div className="flex h-full flex-col md:flex-row">
                {/* Map */}
                <div className="h-64 shrink-0 md:h-auto md:flex-1 relative order-1 md:order-2">
                    <MapView className="h-full" />
                </div>

                {/* Offers sidebar */}
                <aside className="flex-1 min-h-0 md:flex-none md:w-[380px] md:shrink-0 border-t md:border-t-0 md:border-r border-border/40 overflow-hidden order-2 md:order-1 flex flex-col">
                    {/* Pushes content below the absolute header+filterbar on desktop */}
                    <div className="hidden md:block h-26 shrink-0" />
                    <OffersFeed activeBrands={activeBrands} searchQuery={searchQuery} />
                </aside>
            </div>

            {/* Header + filterbar float above the map */}
            <div className="absolute inset-x-0 top-0 z-50 flex flex-col">
                <div className="relative z-10 bg-background/70 backdrop-blur-xl border-b border-border/60">
                    <Header />
                </div>
                <BrandFilterBar activeBrands={activeBrands} onToggle={handleToggle} searchQuery={searchQuery} onSearchChange={setSearchQuery} />
            </div>
        </div>
    );
}
