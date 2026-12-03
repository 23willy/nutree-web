"use client";

import {useLayoutEffect, useRef, useState} from "react";
import {Check, Plus} from "lucide-react";
import {useFluidHover, useRegisterFluidHoverItem} from "@/hooks/use-fluid-hover";
import {FluidHoverHighlight} from "@/components/fluid-hover-highlight";
import {fontWeights} from "@/lib/font-weight";

interface ChoiceRowProps<T extends string> {
    options: readonly T[]
    labels?: Partial<Record<T, string>>
    selected: readonly T[]
    multiple?: boolean
    blocked?: readonly T[]
    blockedTag?: string
    onChange: (selected: T[]) => void
}

type Layout = { mode: "equal" | "fit" } | { mode: "grid", columns: number };

// picks the layout from the options' natural widths: equal columns in one row, content-sized in one row, or a grid of at most half the options per row whose columns still fit the widest option; measured, so it holds in any language.
function measureLayout(container: HTMLElement): Layout {
    const buttons = [...container.querySelectorAll<HTMLElement>("[data-choice]")];
    if (buttons.length === 0) return { mode: "equal" };

    const widths = buttons.map((button) => {
        const style = getComputedStyle(button);
        const chrome = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
        return (button.querySelector<HTMLElement>("[data-choice-content]")?.offsetWidth ?? 0) + chrome;
    });
    const gap = parseFloat(getComputedStyle(container).columnGap || "0");
    const fitsColumns = (columns: number, width: number) => width * columns + gap * (columns - 1) <= container.clientWidth;
    const widest = Math.max(...widths);

    if (fitsColumns(buttons.length, widest)) return { mode: "equal" };
    if (fitsColumns(buttons.length, widths.reduce((sum, w) => sum + w, 0) / buttons.length)) return { mode: "fit" };

    let columns = Math.ceil(buttons.length / 2);
    while (columns > 1 && !fitsColumns(columns, widest)) columns--;
    return { mode: "grid", columns };
}

const sameLayout = (a: Layout, b: Layout) => a.mode === b.mode && (a.mode !== "grid" || b.mode !== "grid" || a.columns === b.columns);

const isBlockedButton = (button: HTMLElement) => button.hasAttribute("disabled");

// a row of choice buttons under one ff fluid-hover highlight; a single pick replaces the selection, a multiple pick toggles, nothing is preselected; falls back to two rows when the options don't fit.
export function ChoiceRow<T extends string>({ options, labels, selected, multiple = false, blocked = [], blockedTag, onChange }: ChoiceRowProps<T>) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [layout, setLayout] = useState<Layout>({ mode: "equal" });
    const hover = useFluidHover(containerRef, { axis: layout.mode === "grid" ? "xy" : "x", isItemDisabled: isBlockedButton });

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const observer = new ResizeObserver(() => {
            const next = measureLayout(container);
            setLayout((current) => sameLayout(current, next) ? current : next);
        });
        observer.observe(container);
        container.querySelectorAll("[data-choice-content]").forEach((content) => observer.observe(content));
        return () => observer.disconnect();
    }, [options.length]);

    const pick = (option: T) => {
        if (!multiple) return onChange([option]);
        onChange(selected.includes(option) ? selected.filter((v) => v !== option) : [...selected, option]);
    }

    return (
        <div
            ref={containerRef}
            {...hover.handlers}
            className={`relative gap-2 ${layout.mode === "grid" ? "grid" : "flex"}`}
            style={layout.mode === "grid" ? { gridTemplateColumns: `repeat(${layout.columns}, minmax(0, 1fr))` } : undefined}
        >
            <FluidHoverHighlight hover={hover} className="rounded-lg" />
            {options.map((option, index) => (
                <ChoiceButton
                    key={option}
                    index={index}
                    registerItem={hover.registerItem}
                    label={labels?.[option] ?? option}
                    active={selected.includes(option)}
                    multiple={multiple}
                    blocked={blocked.includes(option)}
                    tag={blockedTag}
                    grow={layout.mode === "equal" ? "flex-1 basis-0" : "flex-auto"}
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
    multiple: boolean
    blocked: boolean
    tag?: string
    grow: string
    onClick: () => void
}

// one choice: tinted + heavier when selected (ghost-span, so nothing shifts); multiple rows add a cell that turns from a plus into a check.
function ChoiceButton({ index, registerItem, label, active, multiple, blocked, tag, grow, onClick }: ChoiceButtonProps) {
    const ref = useRef<HTMLButtonElement>(null);
    useRegisterFluidHoverItem(registerItem, index, ref);

    return (
        <button
            ref={ref}
            type="button"
            data-choice=""
            aria-pressed={active}
            disabled={blocked}
            onClick={onClick}
            className={`relative h-9 ${grow} rounded-lg border border-border px-3 text-sm transition-[background-color,color] duration-80 ${
                active ? "bg-active text-foreground" : "text-muted-foreground"
            }`}
        >
            <span data-choice-content="" className={"inline-flex items-center gap-1.5 whitespace-nowrap" + (blocked ? " opacity-50" : "")}>
                {multiple && (
                    <span aria-hidden="true" className="grid size-3.5 shrink-0 place-items-center">
                        <Plus strokeWidth={2.5} className={`col-start-1 row-start-1 size-3.5 transition-[opacity,scale] duration-80 ${active ? "scale-50 opacity-0" : "scale-100 opacity-60"}`} />
                        <Check strokeWidth={2.5} className={`col-start-1 row-start-1 size-3.5 transition-[opacity,scale] duration-80 ${active ? "scale-100 opacity-100" : "scale-50 opacity-0"}`} />
                    </span>
                )}
                <span className="inline-grid">
                    <span
                        className="col-start-1 row-start-1 transition-[font-variation-settings] duration-80"
                        style={{ fontVariationSettings: active ? fontWeights.semibold : fontWeights.normal }}
                    >
                        {label}
                    </span>
                    <span aria-hidden="true" className="invisible col-start-1 row-start-1" style={{ fontVariationSettings: fontWeights.semibold }}>
                        {label}
                    </span>
                </span>
            </span>
            {blocked && tag && (
                <span className="absolute -top-2 right-1.5 rounded-full border border-border bg-background px-1.5 text-[10px] leading-4 text-muted-foreground">
                    {tag}
                </span>
            )}
        </button>
    )
}
