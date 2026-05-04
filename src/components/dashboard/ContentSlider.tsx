"use client";

import { useState, useEffect, useRef } from "react";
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

export function ContentSlider({ title, items, interval = 4000, className }: ContentSliderProps) {
    const [current, setCurrent] = useState(0);
    const [paused, setPaused] = useState(false);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const startTimer = () => {
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
            setCurrent(prev => (prev + 1) % items.length);
        }, interval);
    };

    useEffect(() => {
        if (paused) {
            if (timerRef.current) clearInterval(timerRef.current);
        } else {
            startTimer();
        }
        return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }, [paused, items.length, interval]);

    const goTo = (index: number) => {
        setCurrent(index);
        if (!paused) startTimer();
    };

    const item = items[current];

    return (
        <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className={cn(
            "rounded-2xl border border-border bg-muted/30 flex flex-col justify-between p-5 h-48 overflow-hidden",
            className
        )}>
            <div>
                <p className="text-[10px] font-medium uppercase tracking-widest text-foreground/35 mb-2.5">
                    {title}
                </p>
                <AnimatePresence mode="wait">
                    <motion.div
                        key={current}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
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

            <div className="flex flex-col gap-2">
                <div className="flex items-center justify-center gap-1.5">
                    {items.map((_, i) => (
                        <button
                            key={i}
                            onClick={() => goTo(i)}
                            className={cn(
                                "rounded-full transition-all duration-200",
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
                            animationPlayState: paused ? "paused" : "running",
                        }}
                    />
                </div>
            </div>
        </div>
    );
}
