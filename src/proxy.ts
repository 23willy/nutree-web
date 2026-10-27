import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, ONBOARDING_COOKIE, PROTECTED_ROUTES, ONBOARDING_ROUTES, AUTH_ROUTES } from "@/core/auth/auth.constants";

export function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;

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

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!_next|favicon.ico|icons|images|api).*)", "/api/board/:path*"]
}