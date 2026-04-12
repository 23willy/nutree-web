"use client";

import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { MessageCircle, Map, ShoppingBasket, ChefHat } from "lucide-react";
import { cn } from "@/lib/utils";
import { MotionFooter } from "@/components/ui/MotionFooter";
import MountainVistaParallax from "@/components/ui/LandscapeScene";

const tiles = [
    {
        href: "/chat",
        icon: MessageCircle,
        label: "Nutrition Chat",
        description: "Ask Nutri anything about food, macros, and meal plans",
        accent: "from-green-500/20 to-emerald-500/10",
        iconColor: "text-green-500",
        glow: "group-hover:shadow-green-500/10",
    },
    {
        href: "/map",
        icon: Map,
        label: "Store Map",
        description: "Find supermarkets and grocery stores near you",
        accent: "from-teal-500/20 to-cyan-500/10",
        iconColor: "text-teal-500",
        glow: "group-hover:shadow-teal-500/10",
    },
    {
        href: "/ingredients",
        icon: ShoppingBasket,
        label: "Ingredients",
        description: "Manage your shopping list and track what you have",
        accent: "from-emerald-500/20 to-green-400/10",
        iconColor: "text-emerald-500",
        glow: "group-hover:shadow-emerald-500/10",
    },
    {
        href: "/recipes",
        icon: ChefHat,
        label: "Recipes",
        description: "Browse and save recipes tailored to your goals",
        accent: "from-lime-500/20 to-green-500/10",
        iconColor: "text-lime-500",
        glow: "group-hover:shadow-lime-500/10",
    },
] as const;

export default function DashboardPage() {
    const router = useRouter();

    return (
        <div className="bg-background text-foreground">
            {/* Hero — full viewport */}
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
                        <p className="text-sm text-foreground/40">Where do you want to go?</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {tiles.map((tile, i) => {
                            const Icon = tile.icon;
                            return (
                                <motion.div
                                    key={tile.href}
                                    className={cn(
                                        "group relative cursor-pointer rounded-2xl border border-border",
                                        "bg-foreground/[0.02] backdrop-blur-sm",
                                        "p-6 flex flex-col gap-4",
                                        "shadow-2xl transition-shadow duration-300",
                                        tile.glow,
                                        "hover:border-foreground/20 hover:bg-foreground/[0.04]"
                                    )}
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.08, duration: 0.4, ease: "easeOut" }}
                                    whileHover={{ scale: 1.02 }}
                                    whileTap={{ scale: 0.98 }}
                                    onClick={() => router.push(tile.href)}
                                >
                                    <div className={cn(
                                        "absolute inset-0 rounded-2xl bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none",
                                        tile.accent
                                    )} />

                                    <div className={cn(
                                        "w-10 h-10 rounded-xl flex items-center justify-center",
                                        "bg-foreground/[0.05] border border-border",
                                        tile.iconColor
                                    )}>
                                        <Icon className="w-5 h-5" />
                                    </div>

                                    <div className="relative">
                                        <div className="font-semibold text-sm text-foreground/90">{tile.label}</div>
                                        <div className="text-xs text-foreground/45 mt-0.5 leading-relaxed">{tile.description}</div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>

                </motion.div>
            </section>

            {/* Landscape scene section */}
            <section className="relative w-full h-[60vh] bg-background text-foreground overflow-hidden">
                <MountainVistaParallax />
            </section>

            <MotionFooter />
        </div>
    );
}
