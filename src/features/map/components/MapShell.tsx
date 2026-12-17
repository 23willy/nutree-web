"use client";

import { useState } from "react";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";

import { AnimatePresence, motion } from "motion/react";
import { Clock, Globe, Loader2, Package, Phone, Plus, Search, Wifi, X } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Header } from "@/components/nav/Header";

import { useMapStore } from "@/features/map/stores/MapStore";
import { SUPERMARKET_BRANDS } from "@/features/map/types/supermarket";
import { useLocale, useTranslation } from "@/features/settings/hooks/useTranslation";
import { flattenOffers, type FlatOffer } from "@/features/offer/offers";
import type { Locale } from "@/locales/registry";

import { importRecipe } from "@/features/board/collaboration.client";

import type { ParsedRecipe } from "@/features/recipe/types/recipeExport";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import offersData from "@/features/offer/offers.json";
import {useBoards} from "@/features/board/hooks/useBoards";
import {BoardSummary} from "@/features/board/types";

const MapView = dynamic(() => import("@/features/map/views/MapView"), {
    ssr: false,
    loading: () => (
        <div className="h-full w-full animate-pulse bg-foreground/5"></div>
    )
});


// ─── Helpers ───────────────────────────────────────────────────────────────────

function getDaysLeft(validUntil: string | undefined): number | null {
    if (!validUntil) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const end = new Date(validUntil);
    end.setHours(0, 0, 0, 0);
    return Math.round((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

// how long an offer still runs, styled by urgency. the two day-count branches share one pair of
// messages: singular is only reachable in the <= 3 branch, so the plural choice stays a plain check.
function ValidityLabel({ validUntil }: { validUntil?: string }) {
    const { t } = useTranslation("map");

    const days = getDaysLeft(validUntil);
    if (days === null) return null;

    if (days < 0) {
        return <span className="flex items-center gap-1 text-[10px] text-foreground/25"><Clock className="h-2.5 w-2.5" />{t("map.validity.expired")}</span>;
    }
    if (days === 0) {
        return <span className="flex items-center gap-1 text-[10px] font-medium text-red-500"><Clock className="h-2.5 w-2.5" />{t("map.validity.today")}</span>;
    }
    if (days <= 3) {
        return (
            <span className="flex items-center gap-1 text-[10px] font-medium text-amber-500">
                <Clock className="h-2.5 w-2.5" />
                {days === 1 ? t("map.validity.dayLeft", { days }) : t("map.validity.daysLeft", { days })}
            </span>
        );
    }
    return (
        <span className="flex items-center gap-1 text-[10px] text-foreground/35">
            <Clock className="h-2.5 w-2.5" />
            {t("map.validity.daysLeft", { days })}
        </span>
    );
}

// ─── Add to board button ───────────────────────────────────────────────────────

function AddToBoardButton({ offer, locale }: { offer: FlatOffer; locale: Locale }) {
    const [loadingId, setLoadingId] = useState<string | null>(null);
    const router = useRouter();

    const { t } = useTranslation("map");
    const { boards } = useBoards();

    const brand = SUPERMARKET_BRANDS.find((b) => b.id === offer.supermarket);
    const name = locale === "German" ? offer.product.names.de : offer.product.names.en;
    const price = (offer.product.price / 100).toFixed(2).replace(".", ",");
    const today = new Date().toLocaleDateString("de-DE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });

    // permission check - viewers can't export
    const targets  = boards.filter((board) => board.role !== "viewer");


    const handleAdd = async (board: BoardSummary) => {
        setLoadingId(board.id);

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
            await importRecipe(board.id, recipe);
            toast.success(t("map.offers.addedToBoard", { board: board.title }), {
                action: {
                    label: t("map.offers.openBoard"),
                    onClick: () => router.push(`/board?document=${board.id}`),
                },
            });
        } catch {
            toast.error(t("map.offers.addFailed"));

        } finally {
            setLoadingId(null);
        }
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <button
                    className="p-1.5 rounded-md border border-border/40 hover:bg-foreground/5 text-foreground/35 hover:text-foreground/70 transition-colors"
                    aria-label={t("map.offers.addToBoard")}
                >
                    {loadingId ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                        <Plus className="h-3.5 w-3.5" />
                    )}
                </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
                {targets.length === 0 ? (
                    <DropdownMenuItem disabled>{t("map.offers.noBoards")}</DropdownMenuItem>
                ) : (
                    targets.map((board) => (
                            <DropdownMenuItem
                                key={board.id}
                                disabled={loadingId === board.id}
                                onClick={() => handleAdd(board)}
                            >
                                {board.title}
                            </DropdownMenuItem>
                    ))
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

// ─── Offer card ────────────────────────────────────────────────────────────────

function OfferCard({ offer, locale }: { offer: FlatOffer; locale: Locale }) {
    const name = locale === "German" ? offer.product.names.de : offer.product.names.en;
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
                                className="text-[9px] px-1.5 py-0.5 rounded-full border border-border/40 text-foreground/45 bg-foreground/3 leading-none"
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
                <ValidityLabel validUntil={offer.product.valid_until} />

                <div className="flex items-center gap-4">
                    {originalPrice && (
                        <span className="text-[11px] text-foreground/30 line-through leading-none">
                            {originalPrice.replace(".", ",")} €
                        </span>
                    )}
                    <span
                        className={cn(
                            "text-sm font-semibold leading-none",
                            discount ? "text-brand" : "text-foreground/90"
                        )}
                    >
                        {price.replace(".", ",")} €
                    </span>
                    <AddToBoardButton offer={offer} locale={locale} />
                </div>
            </div>
        </div>
    );
}

// ─── Offers feed ───────────────────────────────────────────────────────────────

function OffersFeed({ activeBrands, searchQuery }: { activeBrands: string[]; searchQuery: string }) {
    const locale = useLocale();
    const { t } = useTranslation("map");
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
                    {` ${t("map.offers.label")}${activeLabel ? ` · ${activeLabel}` : ""}`}
                </p>
                <p className="text-xs text-foreground/40">{t("map.offers.exampleData")}</p>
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
                                    locale={locale}
                                />
                            ))
                        ) : (
                            <div className="flex flex-col items-center justify-center gap-2 py-16 text-center px-6">
                                <Package className="h-8 w-8 text-foreground/20" />
                                <p className="text-sm text-foreground/40">{t("map.offers.empty")}</p>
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
    const { t } = useTranslation("map");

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
                    placeholder={t("map.offers.search")}
                    className="h-7 w-36 rounded-full border border-border/40 bg-foreground/3 pl-7 pr-3 text-xs text-foreground/70 placeholder:text-foreground/30 focus:outline-none focus:border-border/70 transition-colors"
                />
            </div>
        </div>
    );
}

// ─── Open/closed helper ────────────────────────────────────────────────────────

function isOpenNow(openingHours?: string): boolean | null {
    if (!openingHours) return null;
    const now = new Date();
    const jsDay = now.getDay(); // 0=Sun
    const osmDay = jsDay === 0 ? 6 : jsDay - 1; // Mo=0…Su=6
    const cur = now.getHours() * 60 + now.getMinutes();
    const IDX: Record<string, number> = { Mo:0, Tu:1, We:2, Th:3, Fr:4, Sa:5, Su:6 };
    let parsed = false;

    for (const rule of openingHours.split(";").map(r => r.trim())) {
        if (/\boff\b/i.test(rule)) continue;
        const m = rule.match(/([A-Z][a-z])(?:-([A-Z][a-z]))?\s+(\d{2}):(\d{2})-(\d{2}):(\d{2})/);
        if (!m) continue;
        parsed = true;
        const s = IDX[m[1]] ?? -1;
        const e = m[2] !== undefined ? (IDX[m[2]] ?? -1) : s;
        if (s === -1 || e === -1) continue;
        const inDay = s <= e ? osmDay >= s && osmDay <= e : osmDay >= s || osmDay <= e;
        const open = parseInt(m[3]) * 60 + parseInt(m[4]);
        const close = parseInt(m[5]) * 60 + parseInt(m[6]);
        if (inDay && cur >= open && cur < close) return true;
    }
    return parsed ? false : null;
}

// ─── Supermarket info panel ────────────────────────────────────────────────────

function SupermarketInfoPanel() {
    const { selectedSupermarket, setSelectedSupermarket } = useMapStore();
    const { t } = useTranslation("map");
    const s = selectedSupermarket;

    return (
        <AnimatePresence>
            {s && (
                // Outer: slides up on open, down on close — no key so it stays mounted when switching stores
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute bottom-4 left-4 right-4 md:right-auto md:w-72 z-10 rounded-xl border border-border/60 bg-background/90 backdrop-blur-xl shadow-lg overflow-hidden"
                >
                    {/* Inner: crossfades content when switching between stores */}
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={s.id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.12 }}
                            className="p-4"
                        >
                            {/* Header */}
                            <div className="flex items-start justify-between gap-3 mb-3">
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <p className="text-sm font-semibold text-foreground/90 leading-snug">{s.name}</p>
                                        {(() => {
                                            const open = isOpenNow(s.openingHours);
                                            if (open === null) return null;
                                            return (
                                                <span className={cn(
                                                    "text-[10px] px-1.5 py-0.5 rounded-full leading-none",
                                                    open
                                                        ? "bg-brand/10 text-brand"
                                                        : "bg-foreground/6 text-foreground/40"
                                                )}>
                                                    {open ? t("map.store.open") : t("map.store.closed")}
                                                </span>
                                            );
                                        })()}
                                    </div>
                                    {s.address && (
                                        <p className="text-xs text-foreground/45 mt-0.5 leading-snug">
                                            {s.address.street} {s.address.housenumber},{" "}
                                            {s.address.postcode} {s.address.city}
                                        </p>
                                    )}
                                </div>
                                <button
                                    onClick={() => setSelectedSupermarket(null)}
                                    className="shrink-0 p-0.5 text-foreground/30 hover:text-foreground/70 transition-colors"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            </div>

                            {/* Details */}
                            <div className="space-y-1.5">
                                {s.openingHours && (
                                    <div className="flex items-start gap-2 text-xs text-foreground/60">
                                        <Clock className="h-3.5 w-3.5 shrink-0 mt-px text-foreground/30" />
                                        <span className="leading-snug">{s.openingHours}</span>
                                    </div>
                                )}
                                {s.phone && (
                                    <div className="flex items-center gap-2 text-xs text-foreground/60">
                                        <Phone className="h-3.5 w-3.5 shrink-0 text-foreground/30" />
                                        <a href={`tel:${s.phone}`} className="hover:text-foreground/90 transition-colors">{s.phone}</a>
                                    </div>
                                )}
                                {s.website && (
                                    <div className="flex items-center gap-2 text-xs text-foreground/60">
                                        <Globe className="h-3.5 w-3.5 shrink-0 text-foreground/30" />
                                        <a href={s.website} target="_blank" rel="noopener noreferrer" className="hover:text-foreground/90 transition-colors truncate">
                                            {s.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                                        </a>
                                    </div>
                                )}
                            </div>

                            {/* Badges */}
                            {(s.wheelchair === "yes" || s.internetAccess) && (
                                <div className="flex gap-1.5 mt-3 pt-3 border-t border-border/30">
                                    {s.wheelchair === "yes" && (
                                        <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-border/40 text-foreground/45 bg-foreground/3">
                                            {t("map.store.wheelchair")}
                                        </span>
                                    )}
                                    {s.internetAccess && (
                                        <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full border border-border/40 text-foreground/45 bg-foreground/3">
                                            <Wifi className="h-2.5 w-2.5" />
                                            {t("map.store.internetAccess")}
                                        </span>
                                    )}
                                </div>
                            )}
                        </motion.div>
                    </AnimatePresence>
                </motion.div>
            )}
        </AnimatePresence>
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
                    <SupermarketInfoPanel />
                </div>

                {/* Offers sidebar */}
                <aside className="flex-1 min-h-0 md:flex-none md:w-95 md:shrink-0 border-t md:border-t-0 md:border-r border-border/40 overflow-hidden order-2 md:order-1 flex flex-col">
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
