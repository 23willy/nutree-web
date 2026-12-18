// shadcn/ui - https://ui.shadcn.com by shadcn
import * as React from "react"

import { cn } from "@/lib/utils"
import { fieldTouchClass, typeClasses } from "@/lib/type-scale"

// the ff bordered field ladder (same as the ff combobox field): framed at rest, muted fill on hover, card fill on focus, red ring on error.
export const fieldFrameClass = cn(
  "h-9 w-full min-w-0 rounded-lg bg-transparent ring-1 ring-border transition-all duration-80",
  "hover:bg-muted/50",
  typeClasses.default.body,
  fieldTouchClass
)

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        fieldFrameClass,
        "px-2.5 outline-none placeholder:text-muted-foreground selection:bg-primary selection:text-primary-foreground",
        "file:text-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium",
        "focus:bg-card",
        "aria-invalid:ring-destructive/50",
        "disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Input }
