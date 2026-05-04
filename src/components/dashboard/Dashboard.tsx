"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { MessageCircle, Map, NotebookPen, ChefHat } from "lucide-react";
import { cn } from "@/lib/utils";
import { MotionFooter } from "@/components/ui/MotionFooter";
import { useTranslation } from "@/settings/hooks/useTranslation";

const TILES = [
    {
        key: "chat" as const,
        href: "/chat",
        icon: MessageCircle,
        accent: "from-green-500/20 to-emerald-500/10",
        iconColor: "text-green-500",
        glow: "group-hover:shadow-green-500/10",
    },
    {
        key: "map" as const,
        href: "/map",
        icon: Map,
        accent: "from-teal-500/20 to-cyan-500/10",
        iconColor: "text-teal-500",
        glow: "group-hover:shadow-teal-500/10",
    },
    {
        key: "board" as const,
        href: "/board",
        icon: NotebookPen,
        accent: "from-emerald-500/20 to-green-400/10",
        iconColor: "text-emerald-500",
        glow: "group-hover:shadow-emerald-500/10",
    },
    {
        key: "recipes" as const,
        href: "/recipes",
        icon: ChefHat,
        accent: "from-lime-500/20 to-green-500/10",
        iconColor: "text-lime-500",
        glow: "group-hover:shadow-lime-500/10",
    },
] as const;

export function DashboardView() {
    const router = useRouter();
    const { translations } = useTranslation("dashboard");

    return (
        <div>
            <section className="relative min-h-screen flex flex-col items-center justify-center p-6 overflow-hidden">
                <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    <div className="absolute top-0 left-1/4 w-96 h-96 bg-green-500/10 rounded-full mix-blend-normal filter blur-[128px] animate-pulse" />
                    <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full mix-blend-normal filter blur-[128px] animate-pulse delay-700" />
                    <div className="absolute top-1/4 right-1/3 w-64 h-64 bg-teal-500/10 rounded-full mix-blend-normal filter blur-[96px] animate-pulse delay-1000" />
                </div>

                <motion.div
                    className="w-full max-w-3xl relative z-10"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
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
                                <motion.div
                                    key={tile.href}
                                    className={cn(
                                        "group relative cursor-pointer rounded-2xl border border-border",
                                        "bg-foreground/2 backdrop-blur-sm",
                                        "p-6 flex flex-col gap-4",
                                        "shadow-2xl transition-shadow duration-300",
                                        tile.glow,
                                        "hover:border-foreground/20 hover:bg-foreground/4"
                                    )}
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.08, duration: 0.4, ease: "easeOut" }}
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => router.push(tile.href)}
                                >
                                    <div className={cn(
                                        "absolute inset-0 rounded-2xl bg-linear-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none",
                                        tile.accent
                                    )} />

                                    <div className={cn(
                                        "w-10 h-10 rounded-xl flex items-center justify-center",
                                        "bg-foreground/5 border border-border",
                                        tile.iconColor
                                    )}>
                                        <Icon className="w-5 h-5" />
                                    </div>

                                    <div className="relative">
                                        <div className="font-semibold text-sm text-foreground/90">{label}</div>
                                        <div className="text-xs text-foreground/45 mt-0.5 leading-relaxed">{description}</div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                </motion.div>
            </section>

            <MotionFooter />
        </div>
    );
}
