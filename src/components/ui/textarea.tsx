// shadcn/ui - https://ui.shadcn.com by shadcn
import * as React from "react"
import { cn } from "@/lib/utils"
import { fieldFrameClass } from "@/components/ui/input"

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
    ({ className, ...props }, ref) => {
        return (
            <textarea
                className={cn(
                    fieldFrameClass,
                    "h-auto min-h-[60px] px-2.5 py-2 outline-none placeholder:text-muted-foreground",
                    "focus:bg-card",
                    "aria-invalid:ring-destructive/50",
                    "disabled:cursor-not-allowed disabled:opacity-50",
                    className
                )}
                ref={ref}
                {...props}
            ></textarea>
        )
    }
)
Textarea.displayName = "Textarea"

export { Textarea }
