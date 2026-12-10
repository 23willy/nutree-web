
const KG_PER_LB = 0.45359237;
const CM_PER_INCH = 2.54;

export interface Unit {
    label: string;
    decimals: number;
    toBase: (value: number) => number;
    fromBase: (value: number) => number;
}

const same = (value: number) => value;

export const UNITS = {
    kg: {
        label: "kg",
        decimals: 1,
        toBase: same,
        fromBase: same
    },
    cm: {
        label: "cm",
        decimals: 0,
        toBase: same,
        fromBase: same
    },
    lb: {
        label: "lb",
        decimals: 1,
        toBase: (lb) => lb * KG_PER_LB,
        fromBase: (kg) => kg / KG_PER_LB,
    },
    ftin: {
        label: "ft/in",
        decimals: 0,
        toBase: (inches) => inches * CM_PER_INCH,
        fromBase: (cm) => cm / CM_PER_INCH,
    },
    eur: {
        label: "€",
        decimals: 2,
        toBase: same,
        fromBase: same
    },
    years: {
        label: "years",
        decimals: 0,
        toBase: same,
        fromBase: same
    }
} satisfies Record<string, Unit>

export type UnitId = keyof typeof UNITS;

export function roundTo(value: number, decimals: number) {
    const factor = 10 ** decimals;
    return Math.round(value * factor) / factor;
}

export function splitInches(total: number): [number, number] {
    let feet = Math.floor(total / 12);
    let inches = Math.round(total - feet * 12);

    if (inches === 12) {
        feet += 1;
        inches = 0;
    }
    return [feet, inches];
}