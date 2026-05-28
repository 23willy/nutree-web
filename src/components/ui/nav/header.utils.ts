export function getInitials(name: string | null, email: string): string {
    if (name?.trim()) {
        const parts = name.trim().split(/\s+/);
        return parts.length >= 2
            ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
            : parts[0][0].toUpperCase();
    }
    return email[0].toUpperCase();
}

export function getStaggerDelay(
    index: number,
    activeIndex: number | null,
    stagger: number
): number {
    if (activeIndex === null || index === activeIndex) return 0;
    const seqIndex = index < activeIndex ? index : index - 1;
    return seqIndex * stagger;
}
