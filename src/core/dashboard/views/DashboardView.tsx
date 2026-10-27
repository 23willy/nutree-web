"use client";

import Link from "next/link";

import { motion } from "motion/react";
import {MessageCircle, Map, NotebookPen, ChefHat} from "lucide-react";
import { cn } from "@/lib/utils";
import { MotionFooter } from "@/components/nav/MotionFooter";
import { Header } from "@/components/nav/header";
import { useTranslation } from "@/core/settings/hooks/useTranslation";
import { ContentSlider } from "@/components/ContentSlider";

import recipesData from "@/data/dashboard/recipesOfTheDay.json";
import offersData from "@/data/dashboard/bestOffers.json";
import seasonalData from "@/data/dashboard/seasonal.json";

const TILES = [
    {
        key: "chat" as const,
        href: "/chat",
        icon: MessageCircle,
        accent: "from-foreground/5 to-foreground/[0.02]",
        glow: "group-hover:shadow-foreground/5",
    },
    {
        key: "map" as const,
        href: "/map",
        icon: Map,
        accent: "from-foreground/5 to-foreground/[0.02]",
        glow: "group-hover:shadow-foreground/5",
    },
    {
        key: "boards" as const,
        href: "/boards",
        icon: NotebookPen,
        accent: "from-foreground/5 to-foreground/[0.02]",
        glow: "group-hover:shadow-foreground/5",
    },
    {
        key: "recipes" as const,
        href: "/recipes",
        icon: ChefHat,
        accent: "from-foreground/5 to-foreground/[0.02]",
        glow: "group-hover:shadow-foreground/5",
    },
] as const;

export function DashboardView() {
    const { translations } = useTranslation("dashboard");

    return (
        <div>
            <Header />
            <section className="relative min-h-[92vh] flex flex-col items-center justify-center p-6 overflow-hidden">
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    <div className="absolute top-0 left-1/4 w-96 h-96 bg-green-500/4 rounded-full mix-blend-normal filter blur-[128px] animate-pulse" />
                    <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-500/4 rounded-full mix-blend-normal filter blur-[128px] animate-pulse delay-700" />
                    <div className="absolute top-1/4 right-1/3 w-64 h-64 bg-teal-500/4 rounded-full mix-blend-normal filter blur-[96px] animate-pulse delay-1000" />
                </div>

                <motion.div
                    className="w-full max-w-3xl relative z-10"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.1 }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                >
                    <div className="mb-10 text-center space-y-3">
                        <h1 className="text-2xl font-semibold tracking-tight text-foreground/90">nutree</h1>
                        <p className="text-sm text-foreground/40">{translations.subtitle}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {TILES.map((tile, i) => {
                            const Icon = tile.icon;
                            const label = translations.tiles?.[tile.key]?.label ?? tile.key;
                            const description = translations.tiles?.[tile.key]?.description ?? "";

                            return (
                                <Link
                                    key={tile.href}
                                    href={tile.href}
                                    className={cn(
                                        "rounded-2xl outline-none",
                                        "focus-visible:ring-2 focus-visible:ring-foreground/40",
                                        "focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                                    )}
                                >
                                    <motion.div
                                        className={cn(
                                            "group relative h-full rounded-2xl border border-border",
                                            "bg-foreground/2 backdrop-blur-sm",
                                            "p-6 flex flex-col gap-4",
                                            "shadow-2xl transition-shadow duration-300",
                                            tile.glow,
                                            "hover:border-foreground/20 hover:bg-foreground/4"
                                        )}
                                        initial={{ opacity: 0, y: 12 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true, amount: 0.1 }}
                                        transition={{ duration: 0.4, delay: i * 0.08, ease: "easeOut" }}
                                        whileHover={{ scale: 1.02 }}
                                        whileTap={{ scale: 0.98 }}
                                    >
                                        <div
                                            className={cn(
                                                "absolute inset-0 rounded-2xl bg-linear-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none",
                                                tile.accent
                                            )}
                                        />

                                        <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-foreground/5 border border-border text-foreground/80">
                                            <Icon className="w-5 h-5" />
                                        </div>

                                        <div className="relative">
                                            <div className="font-semibold text-sm text-foreground/90">{label}</div>
                                            <div className="text-xs text-foreground/45 mt-0.5 leading-relaxed">{description}</div>
                                        </div>
                                    </motion.div>
                                </Link>
                            )
                        })}
                    </div>
                </motion.div>
            </section>

            <div className="w-full border-t border-border/60" />

            <section className="px-[5%] pt-8 pb-16">
                <h2 className="text-lg font-semibold text-foreground/70 mb-6">Quick finds</h2>
                <div className="grid grid-cols-3 gap-4">
                    <ContentSlider title={recipesData.title} items={recipesData.items} interval={8000} />
                    <ContentSlider title={offersData.title} items={offersData.items} interval={8000} />
                    <ContentSlider title={seasonalData.title} items={seasonalData.items} interval={8000} />
                </div>
            </section>

            <MotionFooter />
        </div>
    );
}