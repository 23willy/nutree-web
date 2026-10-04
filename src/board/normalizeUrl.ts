const ALLOWED_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);
const DOMAIN = /^([^.]+\.)+[^.]*[a-z][^.]*$/i;
const MAIL_ADDRESS = /^[^@\s]+@([^@\s.]+\.)+[^@\s.]*[a-z][^@\s.]*$/i;

// Turns typed input into a safe absolute URL: adds https:// when no scheme is given, null for empty, invalid, non-web or dotless addresses
export function normalizeUrl(input: string): string | null {
    const trimmed = input.trim();

    if (!trimmed) {
        return null;
    }

    const withScheme = trimmed.includes("://") || /^mailto:/i.test(trimmed) ? trimmed : `https://${trimmed.replace(/^\/\//, "")}`;

    try {
        const url = new URL(withScheme);

        if (!ALLOWED_PROTOCOLS.has(url.protocol)) {
            return null;
        }

        const isValid = url.protocol === "mailto:" ? MAIL_ADDRESS.test(decodeURIComponent(url.pathname)) : DOMAIN.test(url.hostname);

        return isValid ? url.href : null;
    } catch {
        return null;
    }
}
