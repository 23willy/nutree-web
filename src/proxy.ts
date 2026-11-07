import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, ONBOARDING_COOKIE, PROTECTED_ROUTES, ONBOARDING_ROUTES, AUTH_ROUTES } from "@/core/auth/auth.constants";
import { STORAGE_KEYS } from "@/lib/storageKeys";

const SUPPORTED_LANGUAGES = ["en", "de"];
const DEFAULT_LANGUAGE = "en";

function languageInPath(pathname: string): string | undefined {
    const firstSegment = pathname.split("/")[1];

    return SUPPORTED_LANGUAGES.includes(firstSegment) ? firstSegment : undefined;
}

function preferredLanguage(request: NextRequest): string {
    const picked = request.cookies.get(STORAGE_KEYS.language)?.value;

    if (picked && SUPPORTED_LANGUAGES.includes(picked)) {
        return picked;
    }

    const browserLanguages = request.headers.get("accept-language")?.split(",") ?? [];

    for (const entry of browserLanguages) {
        const language = entry.trim().slice(0,2).toLowerCase();

        if (SUPPORTED_LANGUAGES.includes(language)) {
            return language;
        }
    }

    return DEFAULT_LANGUAGE;
}

export function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

    if (languageInPath(pathname)) {
        const plainUrl = request.nextUrl.clone();
        plainUrl.pathname = "/" + pathname.split("/").slice(2).join("/");
        return NextResponse.redirect(plainUrl);
    }

    const session = request.cookies.get(AUTH_COOKIE);
    const onboardingComplete = request.cookies.get(ONBOARDING_COOKIE)?.value === "true";

    const isProtectedRoute = PROTECTED_ROUTES.some(route => pathname.startsWith(route));
    const isOnboardingRoute = ONBOARDING_ROUTES.some(route => pathname.startsWith(route));
    const isAuthRoute = AUTH_ROUTES.some(route => pathname.startsWith(route));

    // gate board api from access without a session
    if (pathname.startsWith("/api/board")) {
        if (!session) {
            return NextResponse.json({ error: "auth.unknown"}, { status: 401 })
        }
        return NextResponse.next();
    }

    // root has no page → straight to where the user belongs
    if (pathname === "/") {
        return NextResponse.redirect(new URL(session ? (onboardingComplete ? "/dashboard" : "/onboarding") : "/login", request.url));
    }

    // not logged in → login
    if ((isProtectedRoute || isOnboardingRoute) && !session) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    // logged in, onboarding done, tries to re-enter onboarding → dashboard
    if (isOnboardingRoute && session && onboardingComplete) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // logged in, onboarding not done, tries to access dashboard → onboarding
    if (isProtectedRoute && session && !onboardingComplete) {
        return NextResponse.redirect(new URL("/onboarding", request.url));
    }

    // logged in, tries to access auth route → dashboard or onboarding
    if (isAuthRoute && session) {
        return NextResponse.redirect(new URL(onboardingComplete ? "/dashboard" : "/onboarding", request.url));
    }

    // serve app in preferred lang
    const localizedUrl = request.nextUrl.clone();
    localizedUrl.pathname = "/" + preferredLanguage(request) + pathname;
    return NextResponse.rewrite(localizedUrl);
}

export const config = {
    matcher: ["/((?!_next|favicon.ico|icons|images|api).*)", "/api/board/:path*"]
}