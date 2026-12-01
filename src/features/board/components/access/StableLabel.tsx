import { Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";

// stacks all labels in one grid cell so the button keeps the width of the longest one
export function StableLabel({ labels, active = 0, pending = false }: { labels: string[]; active?: number; pending?: boolean }) {
    return (
        <span className="relative grid">
            {labels.map((label, index) => (
                <span
                    key={index}
                    className={cn("col-start-1 row-start-1", (pending || index !== active) && "invisible")}
                    aria-hidden={pending || index !== active}
                >
                    {label}
                </span>
            ))}
            {pending && (
                <span className="absolute inset-0 flex items-center justify-center">
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    <span className="sr-only">{labels[active]}</span>
                </span>
            )}
        </span>
    );
}
