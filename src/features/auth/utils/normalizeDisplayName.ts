// control, format, surrogate and private-use characters: everything that renders as nothing, or
// reorders what renders around it, such as zero-width spaces and the bidi overrides.
const INVISIBLE = /[\p{Cc}\p{Cf}\p{Cs}\p{Co}]/gu;
const WHITESPACE_RUN = /\s+/gu;

// cleans a display name for storage: whitespace is folded to single spaces on both sides of the
// strip — before, so tabs and newlines survive as spaces rather than vanishing with the other
// control characters; after, so removing an invisible between two spaces leaves no gap.
export function normalizeDisplayName(value: string): string {
    return value
        .replace(WHITESPACE_RUN, " ")
        .replace(INVISIBLE, "")
        .replace(WHITESPACE_RUN, " ")
        .trim();
}
