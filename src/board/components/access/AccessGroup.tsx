import { ReactNode, useId } from "react";

// section with a heading styled like the settings command groups
export function AccessGroup({ heading, children }: { heading: string; children: ReactNode }) {
    const id = useId();

    return (
        <section aria-labelledby={id} className="p-1">
            <h3 id={id} className="px-2 py-1.5 text-xs font-medium text-muted-foreground">
                {heading}
            </h3>
            {children}
        </section>
    );
}
