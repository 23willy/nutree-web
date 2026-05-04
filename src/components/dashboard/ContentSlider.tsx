"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

export interface SliderItem {
    id: string;
    icon?: string;
    label: string;
    description: string;
    meta?: string;
}

interface ContentSliderProps {
    title: string;
    items: SliderItem[];
    interval?: number;
    className?: string;
}

const variants = {
    enter: (dir: number) => ({ opacity: 0, x: dir * 48 }),
    center: { opacity: 1, x: 0 },
    exit: (dir: number) => ({ opacity: 0, x: dir * -48 }),
};

export function ContentSlider({ title, items, interval = 4000, className }: ContentSliderProps) {
    const [current, setCurrent] = useState(0);
    const [direction, setDirection] = useState(1);
    const [hovered, setHovered] = useState(false);
    // bumped on manual dot-clicks so the interval cadence resets after navigation
    const [version, setVersion] = useState(0);

    // Interval stays alive while not hovered — never paused by tab state, which could
    // get stuck if visibilitychange fires without a matching reset (DevTools, prompts, etc.).
    // document.hidden is checked inside the callback to skip advances in background tabs
    // without ever stopping the interval itself.
    useEffect(() => {
        if (hovered) return;
        const id = setInterval(() => {
            if (document.hidden) return;
            setDirection(1);
            setCurrent(prev => (prev + 1) % items.length);
        }, interval);
        return () => clearInterval(id);
    }, [version, hovered, items.length, interval]);

    const goTo = (index: number) => {
        setDirection(index > current ? 1 : -1);
        setCurrent(index);
        setVersion(v => v + 1);
    };

    const item = items[current];

    return (
        <div
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            className={cn(
                "rounded-2xl border border-border bg-muted/30 flex flex-col justify-between p-5 h-48 overflow-hidden",
                className
            )}
        >
            <div>
                <p className="text-[10px] font-medium uppercase tracking-widest text-foreground/35 mb-2.5">
                    {title}
                </p>
                <AnimatePresence mode="wait" custom={direction}>
                    <motion.div
                        key={current}
                        custom={direction}
                        variants={variants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{ duration: 0.22, ease: "easeOut" }}
                        className="flex items-start gap-3"
                    >
                        {item.icon && (
                            <span className="text-2xl leading-none mt-0.5 shrink-0" role="img">
                                {item.icon}
                            </span>
                        )}
                        <div>
                            <p className="text-sm font-semibold text-foreground/90 leading-snug">{item.label}</p>
                            <p className="text-xs text-foreground/45 mt-1 leading-relaxed line-clamp-2">{item.description}</p>
                            {item.meta && (
                                <p className="text-[10px] text-foreground/30 mt-1.5 font-medium">{item.meta}</p>
                            )}
                        </div>
                    </motion.div>
                </AnimatePresence>
            </div>

            <div className="flex flex-col gap-5">
                <div className="flex items-center justify-center gap-1.5">
                    {items.map((_, i) => (
                        <button
                            key={i}
                            onClick={() => goTo(i)}
                            className={cn(
                                "rounded-full transition-all duration-200 hover:scale-125",
                                i === current
                                    ? "w-3 h-1.5 bg-foreground/50"
                                    : "w-1.5 h-1.5 bg-foreground/20 hover:bg-foreground/35"
                            )}
                        />
                    ))}
                </div>

                <div className="w-full h-px bg-foreground/10 rounded-full overflow-hidden">
                    <div
                        key={current}
                        className="h-full bg-foreground/30 rounded-full origin-left"
                        style={{
                            animation: `scaleX ${interval}ms linear forwards`,
                            animationPlayState: hovered ? "paused" : "running",
                        }}
                    />
                </div>
            </div>
        </div>
    );
}