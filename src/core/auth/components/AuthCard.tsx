import type { ReactNode } from "react";
import Image from "next/image";
import GradientText from "@/components/effects/GradientText";
import { BGPattern } from "@/components/effects/BGPattern";
import SideRays from "@/components/SideRays";

interface AuthCardProps {
    title: string;
    subtitle: string;
    children: ReactNode;
}

export default function AuthCard({ title, subtitle, children }: AuthCardProps) {
    return (
        <div className="relative min-h-[calc(100vh-3.5rem)] flex items-center justify-center p-4 bg-background">

            <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
                <SideRays
                    rayColor1="#68cc16"
                    rayColor2="#ffffff"
                    origin="top-right"
                    speed={2.5}
                    intensity={1.1}
                    spread={2}
                    tilt={-1}
                    saturation={1.7}
                    blend={0.73}
                    falloff={1.4}
                    opacity={1}
                />
            </div>

            <BGPattern
                variant="dots"
                mask="fade-edges"
                size={28}
                fill="color-mix(in srgb, var(--foreground) 10%, transparent)"
                className="absolute z-0"
            />

            {/* Liquid glass shell */}
            <div className="relative z-10 w-full max-w-xl">
                <div className="flex w-full rounded-2xl overflow-hidden
                    border border-white/20 dark:border-white/10
                    shadow-[0_8px_48px_rgba(0,0,0,0.18)]
                    backdrop-blur-[2px]">

                    {/* Card — 2/3, overlaps image by border-radius so corners reveal image */}
                    <div className="flex-2 min-w-0 relative z-10 -mr-[calc(var(--radius)+8px)]">
                        <div className="bg-card backdrop-blur-xl text-card-foreground h-full rounded-r-2xl shadow-[4px_0_20px_rgba(0,0,0,0.10)]">

                            {/* Branding */}
                            <div className="gap-2 px-4 pt-4 pb-4">
                                <div className="flex items-baseline">
                                    <p className="text-base font-semibold text-foreground/100 tracking-tight">nutree</p>
                                    <span className="text-base text-green-400 mr-4">.</span>
                                </div>
                            </div>

                            <div className="border-t border-border" />

                            <div className="px-8 py-3">
                                <GradientText>
                                    <p className="text-xs font-medium text-muted-foreground tracking-wide">
                                        {title}
                                        <span className="text-foreground/50"> · {subtitle}</span>
                                    </p>
                                </GradientText>
                            </div>

                            <div className="border-t border-border" />

                            {children}
                        </div>
                    </div>

                    {/* Image — 1/3 */}
                    <div className="flex-1 relative overflow-hidden">
                        <Image
                            src="https://cdn.pixabay.com/photo/2023/09/25/12/49/trees-8274904_1280.jpg"
                            alt=""
                            fill
                            sizes="33vw"
                            className="object-cover object-left scale-110"
                        />
                        {/* bottom blur */}
                        <div className="absolute bottom-0 left-0 right-0 h-1/2 backdrop-blur-[6px] mask-[linear-gradient(to_top,black_30%,transparent)]" />
                        {/* top blur */}
                        <div className="absolute top-0 left-0 right-0 h-1/3 backdrop-blur-[6px] mask-[linear-gradient(to_bottom,black_30%,transparent)]" />
                        {/* left edge blur into card */}
                        <div className="absolute inset-y-0 left-0 w-8 backdrop-blur-xs mask-[linear-gradient(to_right,black_30%,transparent)]" />
                    </div>

                </div>
            </div>
        </div>
    );
}