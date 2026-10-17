import {roundTo, splitInches, UnitId, UNITS} from "@/lib/units";
import {useState} from "react";
import {Select, SelectContent, SelectItem, SelectTrigger} from "@/components/ui/select";
import {cn} from "@/lib/utils";

interface Props {
    id?: string;
    value: number | undefined;
    onChange: (value: number | undefined) => void;
    onBlur?: () => void;
    units: readonly [UnitId, ...UnitId[]];
    labels?: Partial<Record<UnitId, string>>;
    unitAriaLabel?: string;
    placeholder?: string;
    invalid?: boolean;
}

const fieldClass = "h-full min-w-0 flex-1 bg-transparent px-3 text-base outline-none placeholder:text-muted-foreground md:text-sm";
const suffixClass = "shrink-0 pr-3 text-sm text-muted-foreground";

// turns a base value into the text fields for a unit
function toDraft(value: number | undefined, unit: UnitId): string[] {
    if (unit === "ftin") {
        return value === undefined ? ["", ""] : splitInches(UNITS.ftin.fromBase(value)).map(String);
    }
    return value === undefined ? [""] : [String(roundTo(UNITS[unit].fromBase(value), UNITS[unit].decimals))];
}

// reads the text fields back into the unit's number
function parseDraft(draft: string[], unit: UnitId): number | undefined {
    if (draft.every((part) => part.trim() === "")) return undefined;

    const numbers = draft.map((part) => (part.trim() === "" ? 0 : Number(part.replace(",", "."))));
    if (numbers.some(Number.isNaN)) return undefined;

    return unit === "ftin" ? numbers[0] * 12 + numbers[1] : numbers[0];
}

export function UnitInput({ id, value, onChange, onBlur, units, labels, unitAriaLabel, placeholder, invalid }: Props) {
    const base = units[0];
    const [unit, setUnit] = useState<UnitId>(base);
    const [draft, setDraft] = useState(() => toDraft(value, base));

    const labelOf = (u: UnitId) => labels?.[u] ?? UNITS[u].label;

    const handleDraftChange = (index: number, text: string) => {
        const next = draft.map((part, i) => (i === index ? text : part));
        setDraft(next);

        const parsed = parseDraft(next, unit);
        onChange(parsed === undefined ? undefined : roundTo(UNITS[unit].toBase(parsed), UNITS[base].decimals));
    };

    const handleUnitChange = (next: string) => {
        const nextUnit = units.find((u) => u === next);
        if (!nextUnit) return;

        setUnit(nextUnit);
        setDraft(toDraft(value, nextUnit));
    };

    const inputProps = {
        type: "text",
        inputMode: "decimal" as const,
        onBlur,
        "aria-invalid": invalid || undefined,
        className: fieldClass,
    }
    return (
        <div
            className={cn(
                "flex h-9 w-full min-w-0 items-center rounded-md border border-input bg-transparent shadow-xs transition-[color,box-shadow]",
                "focus-within:border-ring focus-within:ring-ring/50 focus-within:ring-[3px]",
                invalid && "border-destructive dark:ring-destructive/40"
            )}
        >
            {unit === "ftin" ? (
                <>
                    <input {...inputProps} id={id} value={draft[0]} placeholder={placeholder} onChange={(e) => handleDraftChange(0, e.target.value)} />
                    <span className={suffixClass}>ft</span>
                    <input {...inputProps} aria-label="in" value={draft[1]} onChange={(e) => handleDraftChange(1, e.target.value)} />
                    <span className={suffixClass}>in</span>
                </>
            ) : (
                <input {...inputProps} id={id} value={draft[0]} placeholder={placeholder} onChange={(e) => handleDraftChange(0, e.target.value)} />
            )}

            {units.length > 1 ? (
                <Select value={unit} onValueChange={handleUnitChange} size="compact">
                    <SelectTrigger variant="borderless" aria-label={unitAriaLabel} className="mr-1 w-auto min-w-0 shrink-0" />
                    <SelectContent>
                        {units.map((u, index) => (
                            <SelectItem key={u} index={index} value={u}>{labelOf(u)}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            ) : (
                <span className={suffixClass}>{labelOf(unit)}</span>
            )}
        </div>
    );
}
