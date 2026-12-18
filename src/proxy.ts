import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, ONBOARDING_COOKIE, PROTECTED_ROUTES, ONBOARDING_ROUTES, AUTH_ROUTES, LEGAL_COOKIE, LEGAL_VERSION } from "@/features/auth/auth.constants";
import { AUTH_COOKIE_OPTIONS, createSessionAccount } from "@/features/auth/appwrite.server";
import { LOCALE_META, preferredLanguage } from "@/locales/registry";
import providers from "@/features/llm/providers.json";

const SUPPORTED_LANGUAGES = ["en", "de"];

function languageInPath(pathname: string): string | undefined {
    const firstSegment = pathname.split("/")[1];

    return SUPPORTED_LANGUAGES.includes(firstSegment) ? firstSegment : undefined;
}

// extract just the origin from the appwrite endpoint env var
const appwriteOrigin = (() => {
    try {
        return new URL(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ?? "").origin;
    } catch {
        return "";
    }
})();

const collaborationSocketOrigin = (() => {
    if (process.env.NEXT_PUBLIC_COLLABORATION !== "hocuspocus") {
        return "";
    }

    try {
        return new URL(process.env.NEXT_PUBLIC_COLLABORATION_SOCKET_URL ?? "ws://localhost:1234").origin;
    } catch {
        return "";
    }
})();

const PROVIDER_ORIGINS = providers.map((provider) => new URL(provider.baseUrl).origin);

const isDev = process.env.NODE_ENV === "development";

// builds the pages  content security policy, only scripts carrying this nonce may run.
function contentSecurityPolicy(nonce: string): string {
    return [
        "default-src 'self'",
        "script-src 'self' 'nonce-" + nonce + "' 'strict-dynamic'" + (isDev ? " 'unsafe-eval'" : ""),
        "style-src 'self' 'unsafe-inline'",
        "font-src 'self' fonts.gstatic.com",
        [
            "connect-src 'self'",
            appwriteOrigin,
            "https://accounts.google.com",
            ...PROVIDER_ORIGINS,
            "https://api.liveblocks.io",
            "wss://api.liveblocks.io",
            collaborationSocketOrigin,
        ].filter(Boolean).join(" "),
        "img-src 'self' data: blob:",
        "worker-src 'self' blob:",
        "frame-src 'none'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
    ].join("; ");
}

function redirectWithNext(request: NextRequest, pathname: string, next: string): NextResponse {
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    url.search = "";
    url.searchParams.set("next", next);
    return NextResponse.redirect(url);
}

async function acceptedLegalVersion(secret: string): Promise<string> {
    try {
        const user = await createSessionAccount(secret).get();
        return user.prefs.legalVersion ?? "";
    } catch {
        return "";
    }
}

export async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

    if (languageInPath(pathname)) {
        const plainUrl = request.nextUrl.clone();
        plainUrl.pathname = "/" + pathname.split("/").slice(2).join("/");
        return NextResponse.redirect(plainUrl);
    }

    const session = request.cookies.get(AUTH_COOKIE);
    const onboardingComplete = request.cookies.get(ONBOARDING_COOKIE)?.value === "true";
    const legalAccepted = request.cookies.get(LEGAL_COOKIE)?.value === LEGAL_VERSION;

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
        return redirectWithNext(request, "/login", pathname + request.nextUrl.search);
    }

    // logged in, onboarding done, tries to re-enter onboarding → dashboard
    if (isOnboardingRoute && session && onboardingComplete) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // logged in, onboarding not done, tries to access dashboard → onboarding
    if (isProtectedRoute && session && !onboardingComplete) {
        return redirectWithNext(request, "/onboarding", pathname + request.nextUrl.search);
    }

    // logged in, new terms not accepted yet → legal update
    if (isProtectedRoute && session && !legalAccepted) {
        const acceptedVersion = await acceptedLegalVersion(session.value);
        let response = redirectWithNext(request, "/legal-update", pathname + request.nextUrl.search);

        if (acceptedVersion === LEGAL_VERSION) {
            response = NextResponse.redirect(request.nextUrl);
        }
        response.cookies.set(LEGAL_COOKIE, acceptedVersion, AUTH_COOKIE_OPTIONS);
        return response;
    }

    // legal update page only for logged in users who still have to accept
    if (pathname.startsWith("/legal-update") && (!session || legalAccepted)) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // logged in, tries to access auth route → dashboard or onboarding
    if (isAuthRoute && session) {
        return NextResponse.redirect(new URL(onboardingComplete ? "/dashboard" : "/onboarding", request.url));
    }

    // serve app in preferred lang
    const nonce = btoa(crypto.randomUUID());
    const policy = contentSecurityPolicy(nonce);

    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-nonce", nonce);
    requestHeaders.set("Content-Security-Policy", policy);

    const localizedUrl = request.nextUrl.clone();
    localizedUrl.pathname = "/" + LOCALE_META[preferredLanguage(request)].tag + pathname;

    const response = NextResponse.rewrite(localizedUrl, { request: { headers: requestHeaders } });
    response.headers.set("Content-Security-Policy", policy);

    return response;
}

export const config = {
    matcher: ["/((?!_next/|favicon.ico|robots.txt|.well-known/|THIRD_PARTY_NOTICES.txt|icons/|images/|atlas/|api/).*)", "/api/board/:path*"]
}