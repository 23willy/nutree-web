export const AUTH_COOKIE = "auth_session";
export const AUTH_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export const PROTECTED_ROUTES = ["/dashboard", "/chat", "/recipes", "/map", "/boards", "/board", "/your-profile"];
export const ONBOARDING_ROUTES = ["/onboarding"];
export const AUTH_ROUTES = ["/login", "/register", "/forgot-password"];

export function safeNext(value: string | null | undefined): string | null {
    if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
        return null;
    }

    return value;
}

export function nextPath(fallback: string): string {
    return safeNext(new URLSearchParams(window.location.search).get("next")) ?? fallback;
}

export const ONBOARDING_COOKIE = "onboarding_complete";
export const ONBOARDING_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function setOnboardingCompleteCookie(value: boolean): void {
    if (typeof document === "undefined") return;
    document.cookie = `${ONBOARDING_COOKIE}=${value}; path=/; SameSite=Lax; Secure; max-age=${ONBOARDING_COOKIE_MAX_AGE}`;
}

export function clearOnboardingCompleteCookie(): void {
    if (typeof document === "undefined") return;
    document.cookie = `${ONBOARDING_COOKIE}=; path=/; SameSite=Lax; Secure; max-age=0`;
}

export const LEGAL_COOKIE = "legal_accepted";
export const TERMS_VERSION = "2026-12-11";
export const PRIVACY_VERSION = "2026-12-11";
export const LEGAL_VERSION = TERMS_VERSION + "." + PRIVACY_VERSION;