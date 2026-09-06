function normalize(text: string): string {
    return text
        .toLowerCase()
        .replace(/ß/g, "ss")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

function toTerms(part: string): string[] {
    return normalize(part.replace(/([a-z0-9])([A-Z])/g, "$1 $2")).split(" ").filter(Boolean);
}

export function settingsSearchTerm(...parts: (string | undefined)[]): string[] {
    const terms: string[] = [];

    for (const part of parts) {
        if (part) {
            terms.push(...toTerms(part));
        }
    }

    return Array.from(new Set(terms));
}

function matchesTerm(terms: string[], word: string): boolean {
    const prefixes = (candidate: string) => terms.some(term => term.startsWith(candidate));

    if (prefixes(word)) {
        return true;
    }

    for (let split = 2; split <= word.length - 2; split++) {
        if (prefixes(word.slice(0, split)) && prefixes(word.slice(split))) {
            return true;
        }
    }

    return false;
}

// number not boolean so it can be used as a sort key
export function settingsFilter(value: string, search: string, keywords: string[] = []): number {
    const query = normalize(search).split(" ").filter(Boolean);

    if (query.length === 0) {
        return 1;
    }

    const terms = [...toTerms(value), ...keywords];

    return query.every((word) => matchesTerm(terms, word)) ? 1 : 0;

}