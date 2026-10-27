"use client";

import { type ReactNode, useRef, useState } from "react";
import { motion } from "motion/react";
import { Pause, Play } from "lucide-react";

import Screensaver from "@/components/fancy/blocks/screensaver";
import { spring } from "@/lib/springs";
import { cn } from "@/lib/utils";

export type FloatingItem = {
    key: string;
    node: ReactNode;
    label?: ReactNode;
    x: number;
    y: number;
    angle: number;
    speed: number;
    onTap?: () => void;
};

type Props = {
    items: FloatingItem[];
    pauseLabel: string;
    corner?: ReactNode;
    className?: string;
    children: ReactNode;
};

const ICON_SHOWN = { opacity: 1, scale: 1, filter: "blur(0px)" };
const ICON_HIDDEN = { opacity: 0, scale: 0.6, filter: "blur(4px)" };
const ICON_ENTER = { type: "tween", duration: spring.fast.duration, ease: "easeOut" } as const;
const ICON_LEAVE = { type: "tween", ...spring.fast.exit, ease: "easeIn" } as const;

// ff surface-1 floor where each item starts at its own spot, angle and speed and bounces dvd-screensaver style behind a frosted surface-2 message card (bottom-anchored on phones to leave the items room); items can be grabbed and thrown, tapped when they take onTap, and the corner bar holds the page's extras plus the pause toggle.
export function FloatingScene({ items, pauseLabel, corner, className, children }: Props) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [paused, setPaused] = useState(false);

    return (
        <div ref={containerRef} className={cn("relative flex items-end justify-center overflow-hidden bg-surface-1 px-4 pb-16 md:items-center md:pb-0", className)}>
            {items.map(({ key, node, label, x, y, angle, speed, onTap }) => (
                <Screensaver
                    key={key}
                    containerRef={containerRef}
                    speed={speed}
                    startPosition={{ x, y }}
                    startAngle={angle}
                    drag
                    paused={paused}
                    label={label}
                    onTap={onTap}
                >
                    {node}
                </Screensaver>
            ))}

            <div className="relative z-10 flex max-w-md flex-col items-center gap-5 rounded-2xl border border-border/60 bg-surface-2/70 p-6 text-center backdrop-blur-xl">
                {children}
            </div>

            <div className="absolute right-4 bottom-4 z-10 flex items-center gap-3 text-xs text-muted-foreground md:right-6 md:bottom-6">
                {corner}
                <PauseToggle paused={paused} onToggle={() => setPaused((p) => !p)} label={pauseLabel} />
            </div>
        </div>
    );
}

// compact ff-sized toggle that pauses the floating items (wcag 2.2.2): pause/play crossfade in one cell per the ff icon-swap recipe, stable label + aria-pressed; hidden under os reduced motion where nothing moves.
function PauseToggle({ paused, onToggle, label }: { paused: boolean; onToggle: () => void; label: string }) {
    return (
        <button
            type="button"
            onClick={onToggle}
            aria-label={label}
            aria-pressed={paused}
            className="inline-flex size-7 motion-reduce:hidden items-center justify-center rounded-md transition-colors hover:bg-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
            <span className="grid size-3.5">
                <motion.span className="col-start-1 row-start-1 flex" initial={false} animate={paused ? ICON_HIDDEN : ICON_SHOWN} transition={paused ? ICON_LEAVE : ICON_ENTER}>
                    <Pause className="size-3.5" />
                </motion.span>
                <motion.span className="col-start-1 row-start-1 flex" initial={false} animate={paused ? ICON_SHOWN : ICON_HIDDEN} transition={paused ? ICON_ENTER : ICON_LEAVE}>
                    <Play className="size-3.5" />
                </motion.span>
            </span>
        </button>
    );
}
