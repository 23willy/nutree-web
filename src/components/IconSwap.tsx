"use client";

import {motion} from "motion/react";
import {LucideIcon} from "lucide-react";
import {spring} from "@/lib/springs";

const SHOWN = { opacity: 1, scale: 1, filter: "blur(0px)" };
const HIDDEN = { opacity: 0, scale: 0.6, filter: "blur(4px)" };
export const swapEnter = { type: "tween", duration: spring.fast.duration, ease: "easeOut" } as const;
const swapLeave = { type: "tween", ...spring.fast.exit, ease: "easeIn" } as const;

interface Props<T extends string> {
    icons: Record<T, LucideIcon>
    value: T
    size?: number
}

// shows the icon for the current value: all icons share one grid cell and crossfade, so the slot never resizes.
export function IconSwap<T extends string>({ icons, value, size = 16 }: Props<T>) {
    return (
        <span className="grid shrink-0" style={{ width: size, height: size }}>
            {(Object.entries(icons) as [T, LucideIcon][]).map(([key, Icon]) => (
                <motion.span
                    key={key}
                    className="col-start-1 row-start-1 flex"
                    initial={false}
                    animate={key === value ? SHOWN : HIDDEN}
                    transition={key === value ? swapEnter : swapLeave}
                >
                    <Icon size={size} />
                </motion.span>
            ))}
        </span>
    )
}
