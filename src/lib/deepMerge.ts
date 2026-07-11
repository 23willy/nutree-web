function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Recursively merges `override` into `base`. Nested plain objects are merged key-by-key
 * so missing keys fall back to `base`; any other value (including arrays) is replaced wholesale.
 */
export function deepMerge<T extends Record<string, unknown>>(base: T, override: Record<string, unknown>): T {
    const result: Record<string, unknown> = { ...base };

    for (const key of Object.keys(override)) {
        const baseValue = result[key];
        const overrideValue = override[key];

        result[key] = isPlainObject(baseValue) && isPlainObject(overrideValue)
            ? deepMerge(baseValue, overrideValue)
            : overrideValue;
    }

    return result as T;
}