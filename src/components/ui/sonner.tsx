// shadcn/ui - https://ui.shadcn.com by shadcn
"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { spring as springEasing } from "motion/react"
import { spring } from "@/lib/springs"
import { typeClass } from "@/lib/type-scale"

// one bare 16px glyph per toast kind, drawn in the board toolbar's stroke style (2px, round caps): check, cross, "!", "i" and a spinning arc.
function ToastIcon({ d, className }: { d: string; className: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden className={`size-4 ${className}`}>
      <path d={d} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

// also used by toasts that render their own cancel button (sonner skips a plain cancel on a non-dismissible toast)
export const toastCancelButtonClass = "h-7 shrink-0 cursor-pointer rounded-lg px-3 text-[length:var(--fs-body-compact,12px)] text-muted-foreground transition-colors duration-80 hover:bg-hover hover:text-foreground"

const enter = String(springEasing(spring.moderate.duration, spring.moderate.bounce))
const exit = String(springEasing(spring.moderate.exit.duration, spring.moderate.bounce))

// the app's toasts: sonner's own look switched off for one raised paper card per toast, the kind told only by a tinted icon of our own (brand green, brand red, brand amber), action buttons in the ff tertiary style, and sonner's slide timed on the moderate spring through --toast-enter / --toast-exit (globals.css).
const Toaster = ({ style, ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: <ToastIcon d="m13 4-6.333 8L3 8.667" className="text-brand" />,
        info: <ToastIcon d="M8 3.25v.01M8 7v6" className="text-muted-foreground" />,
        warning: <ToastIcon d="M8 3v6.5M8 12.75v.01" className="text-brand-amber" />,
        error: <ToastIcon d="m4 4 8 8M4 12l8-8" className="text-brand-red" />,
        loading: <ToastIcon d="M8 2.5a5.5 5.5 0 1 1-5.5 5.5" className="animate-spin text-muted-foreground" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: "flex w-(--width) items-center gap-3 rounded-xl bg-surface-4 p-3 pl-4 font-sans text-foreground shadow-surface-5",
          icon: "relative flex size-4 shrink-0 items-center justify-center",
          content: "flex min-w-0 flex-1 flex-col gap-0.5",
          title: `${typeClass("body")} font-medium`,
          description: `${typeClass("caption")} text-muted-foreground`,
          actionButton: [
            "ml-auto h-7 shrink-0 cursor-pointer rounded-lg px-3 whitespace-nowrap outline-none",
            "text-[length:var(--fs-body-compact,12px)] leading-[var(--lh-body-compact,18px)] font-medium text-foreground",
            "bg-[var(--tint)] transition-colors duration-80 hover:bg-[var(--tint-hover)] active:bg-[var(--tint)]",
            "focus-visible:ring-1 focus-visible:ring-[color:var(--focus-ring,#6B97FF)]",
          ].join(" "),
          cancelButton: toastCancelButtonClass,
        },
      }}
      style={
        {
          "--toast-enter": enter,
          "--toast-exit": exit,
          ...style,
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { toast } from "sonner"
export { Toaster }
