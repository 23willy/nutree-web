"use client";

import {useRef} from "react";
import {useFluidHover, useRegisterFluidHoverItem} from "@/hooks/use-fluid-hover";
import {FluidHoverHighlight} from "@/components/fluid-hover-highlight";
import {fontWeights} from "@/lib/font-weight";

interface ChoiceRowProps<T extends string> {
    options: readonly T[]
    labels?: Partial<Record<T, string>>
    selected: readonly T[]
    multiple?: boolean
    onChange: (selected: T[]) => void
}

// a row of choice buttons under one ff fluid-hover highlight; a single pick replaces the selection, a multiple pick toggles, nothing is preselected.
export function ChoiceRow<T extends string>({ options, labels, selected, multiple = false, onChange }: ChoiceRowProps<T>) {
    const containerRef = useRef<HTMLDivElement>(null);
    const hover = useFluidHover(containerRef, { axis: "x" });

    const pick = (option: T) => {
        if (!multiple) return onChange([option]);
        onChange(selected.includes(option) ? selected.filter((v) => v !== option) : [...selected, option]);
    }

    return (
        <div ref={containerRef} {...hover.handlers} className="relative flex gap-2">
            <FluidHoverHighlight hover={hover} className="rounded-lg" />
            {options.map((option, index) => (
                <ChoiceButton
                    key={option}
                    index={index}
                    registerItem={hover.registerItem}
                    label={labels?.[option] ?? option}
                    active={selected.includes(option)}
                    onClick={() => pick(option)}
                />
            ))}
        </div>
    )
}

interface ChoiceButtonProps {
    index: number
    registerItem: (index: number, element: HTMLElement | null) => void
    label: string
    active: boolean
    onClick: () => void
}

// one choice: registers with the row's fluid hover and gets heavier when selected via the ghost-span pattern, so the row never shifts.
function ChoiceButton({ index, registerItem, label, active, onClick }: ChoiceButtonProps) {
    const ref = useRef<HTMLButtonElement>(null);
    useRegisterFluidHoverItem(registerItem, index, ref);

    return (
        <button
            ref={ref}
            type="button"
            aria-pressed={active}
            onClick={onClick}
            className={`relative flex-1 px-3 py-2 rounded-lg text-sm border transition-colors ${
                active ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground"
            }`}
        >
            <span className="inline-grid">
                <span
                    className="col-start-1 row-start-1 transition-[color,font-variation-settings] duration-80"
                    style={{ fontVariationSettings: active ? fontWeights.semibold : fontWeights.normal }}
                >
                    {label}
                </span>
                <span aria-hidden="true" className="invisible col-start-1 row-start-1" style={{ fontVariationSettings: fontWeights.semibold }}>
                    {label}
                </span>
            </span>
        </button>
    )
}
