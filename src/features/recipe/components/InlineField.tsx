import { useState, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { fieldTouchClass } from "@/lib/size-context";

// edit-in-place field with the app's Input states (fieldFrameClass in components/ui/input): muted fill on hover, card fill + border ring on focus;
// a filled field drops the ring at rest so the editor reads like the recipe
export const inlineFieldClass = cn(
    "min-w-0 rounded-lg bg-transparent px-2 outline-none transition-all duration-80",
    "placeholder:text-muted-foreground hover:bg-muted/50 focus:bg-card focus:ring-1 focus:ring-border",
    fieldTouchClass
);

// a remove button that stays out of the way until its row is hovered or focused, always shown on touch; -my-1 keeps its 28px out of the row height
export const rowActionClass = cn(
    "-my-1 opacity-0 transition-opacity duration-80 pointer-events-none",
    "group-hover/row:pointer-events-auto group-hover/row:opacity-100 group-focus-within/row:pointer-events-auto group-focus-within/row:opacity-100",
    "pointer-coarse:pointer-events-auto pointer-coarse:opacity-100"
);

type AutoWidthInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "className"> & {
    value: string;
    // a number field: tabular digits on the input AND its width copy (else the copy measures narrower and clips), no spin buttons
    numeric?: boolean;
    // off for fields that stay out of sight while empty (the note)
    emptySlot?: boolean;
    // extra classes while the framed slot shows (empty or being typed in)
    slotClassName?: string;
    className?: string;
    inputClassName?: string;
};

const numericInputClass = "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none";

// an empty field follows the app's Input (fieldFrameClass) at the compact step of the size ladder: border ring at rest, 28px tall, 8px inside padding,
// so it fits the recipe's 32px rows
export const emptySlotClass = "ring-1 ring-border";

// an input exactly as wide as its text (or placeholder): an invisible copy of the text gives the width and the input lies over it,
// so the browser's own minimum input width never applies; -mx-1 against px-1 keeps the text where plain text would sit, the hover fill reaches 4px past it
// filled, it hangs 4px out on both sides so its text sits exactly where the reading view's text does;
// empty, it is a framed slot: it reaches 8px out to the left so its placeholder starts on the same line as the column's text, keeps its right edge in the flow (no overlap);
// the size is decided once, when the field mounts: a field that started empty keeps the slot's size and padding for the whole edit, filled or not,
// and one that started with text stays plain text, so nothing moves while typing, on focus or on blur; the border shows only while the field is empty
export function AutoWidthInput({ value, placeholder, numeric = false, emptySlot = true, slotClassName, className, inputClassName, ...props }: AutoWidthInputProps) {
    const [startedEmpty] = useState(value === "");
    const slot = emptySlot && startedEmpty;

    return (
        <span className={cn("relative inline-block min-w-0 max-w-full", slot ? "mr-0 -ml-2 h-7 min-w-14" : "-mx-1 h-6", numeric && "tabular-nums", className, slot && slotClassName)}>
            {/* width copy: the text, and for a slot also the placeholder, so the first typed letter never makes the field narrower */}
            <span aria-hidden className={cn("invisible grid overflow-hidden whitespace-pre", slot ? "px-2" : "px-1", slot && numeric && "pr-3", fieldTouchClass)}>
                <span className="col-start-1 row-start-1">{value || " "}</span>
                {(startedEmpty || value === "") && <span className="col-start-1 row-start-1">{placeholder}</span>}
            </span>
            <input
                type={numeric ? "number" : undefined}
                inputMode={numeric ? "decimal" : undefined}
                step={numeric ? "any" : undefined}
                min={numeric ? 0 : undefined}
                value={value}
                placeholder={placeholder}
                className={cn(inlineFieldClass, "absolute inset-0 h-full w-full", slot ? cn("px-2", value === "" && emptySlotClass, numeric && "text-right") : "px-1", numeric && cn(numericInputClass, "tabular-nums"), inputClassName)}
                {...props}
            ></input>
        </span>
    );
}
