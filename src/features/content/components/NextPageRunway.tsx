"use client";

import { useEffect, useRef, type RefObject } from "react";
import Link from "next/link";
import { motion, useMotionValue, type MotionValue } from "motion/react";
import { ArrowRight } from "lucide-react";
import { typeClass } from "@/lib/type-scale";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/features/settings/hooks/useTranslation";
import { scrollPageTo } from "@/features/content/content";

// how far past the content a reader scrolls to open the next page.
const RUNWAY = 320;
// height of the pinned line + link band (h-12), which the content above it has to clear.
export const RUNWAY_BAR_HEIGHT = 48;
// stop scrolling partway into the runway for this long and the page eases back to the content's end.
const SETTLE_MS = 600;
// a wheel event after this long a pause starts a fresh gesture; touch scrolling unlocks this long after the finger lifts.
const GESTURE_GAP_MS = 200;

// eats the rest of the gesture that opened the next page, so the new page doesn't arrive already scrolled: wheel events until the first pause, and on touch screens page scrolling locked until the finger is up plus that pause, which also cuts off the swipe's momentum. lives on window, past the old page's unmount.
function swallowRestOfGesture(touching: boolean) {
    let last = performance.now();
    const swallow = (event: WheelEvent) => {
        const now = performance.now();
        if (now - last > GESTURE_GAP_MS) return window.removeEventListener("wheel", swallow);
        last = now;
        event.preventDefault();
    };
    window.addEventListener("wheel", swallow, { passive: false });

    if (!window.matchMedia("(pointer: coarse)").matches) return;

    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";

    const release = () => {
        window.removeEventListener("touchend", lift);
        window.removeEventListener("touchcancel", lift);
        window.setTimeout(() => (root.style.overflow = overflow), GESTURE_GAP_MS);
    };
    const lift = (event: TouchEvent) => {
        if (event.touches.length === 0) release();
    };

    if (!touching) return release();
    window.addEventListener("touchend", lift);
    window.addEventListener("touchcancel", lift);
}

// how far the page has scrolled into the runway, from where its top meets the bottom of the screen to the end of the page, as 0..1 glued to the scroll position (direct manipulation, like ff's drag-resize, so any input fills it in one smooth pass); only a scroll gesture (wheel, trackpad, touch) reaching the end calls onComplete, once, while keys, the scrollbar and restored scroll positions never open the next page; stopping short eases the page back to the runway's start so the line drains with it.
function useScrollRunway(runwayRef: RefObject<HTMLElement | null>, onComplete: () => void): MotionValue<number> {
    const progress = useMotionValue(0);

    useEffect(() => {
        let fired = false;
        let gesture = false;
        let touching = false;
        let settle = 0;

        const byGesture = () => {
            gesture = true;
        };
        const byOther = () => {
            gesture = false;
        };
        const track = (event: TouchEvent) => {
            touching = event.touches.length > 0;
            if (touching) gesture = true;
        };

        const measure = () => {
            const runway = runwayRef.current;
            if (!runway || fired) return;

            const start = runway.getBoundingClientRect().top + window.scrollY - window.innerHeight;
            const end = document.documentElement.scrollHeight - window.innerHeight;
            const value = Math.min(Math.max((window.scrollY - start) / (end - start), 0), 1);
            progress.set(value);
            window.clearTimeout(settle);

            if (value >= 0.995 && gesture) {
                fired = true;
                swallowRestOfGesture(touching);
                onComplete();
                return;
            }

            if (value > 0) settle = window.setTimeout(() => scrollPageTo(start), SETTLE_MS);
        };

        measure();
        window.addEventListener("scroll", measure, { passive: true });
        window.addEventListener("resize", measure);
        window.addEventListener("wheel", byGesture, { passive: true });
        window.addEventListener("keydown", byOther);
        window.addEventListener("mousedown", byOther);
        window.addEventListener("touchstart", track, { passive: true });
        window.addEventListener("touchend", track, { passive: true });
        window.addEventListener("touchcancel", track, { passive: true });

        return () => {
            window.clearTimeout(settle);
            window.removeEventListener("scroll", measure);
            window.removeEventListener("resize", measure);
            window.removeEventListener("wheel", byGesture);
            window.removeEventListener("keydown", byOther);
            window.removeEventListener("mousedown", byOther);
            window.removeEventListener("touchstart", track);
            window.removeEventListener("touchend", track);
            window.removeEventListener("touchcancel", track);
        };
    }, [runwayRef, progress, onComplete]);

    return progress;
}

// the end of a page pointing at the next one: a runway of extra scroll below the content, and pinned to the bottom of the screen a hairline across the whole page that fills left to right with the scroll, the next page's name under it as a plain link (keyboard, screen readers, a click).
export function NextPageRunway({ href, title, onComplete }: { href: string; title: string; onComplete: () => void }) {
    const { t } = useTranslation("common");
    const runway = useRef<HTMLDivElement>(null);
    const progress = useScrollRunway(runway, onComplete);

    return (
        <>
            <div ref={runway} aria-hidden style={{ height: RUNWAY }} />

            <div className="not-typeset sticky bottom-0 -mx-4 h-12 bg-surface-2 md:-mx-10">
                <span aria-hidden className="relative block h-px w-full bg-border">
                    <motion.span className="absolute inset-0 origin-left bg-foreground" style={{ scaleX: progress }} />
                </span>

                <div className="px-4 pt-3 md:px-10">
                    <Link
                        href={href}
                        className={cn(
                            typeClass("caption"),
                            "group flex w-fit items-center gap-1.5 text-muted-foreground no-underline transition-colors duration-80 hover:text-foreground"
                        )}
                    >
                        {t("nextPage.label")}: {title}
                        <ArrowRight size={12} className="transition-transform duration-80 group-hover:translate-x-0.5" />
                    </Link>
                </div>
            </div>
        </>
    );
}
