import {NextRequest, NextResponse} from "next/server";
import {env} from "@/lib/env";

const DASHBOARD_ROUTES = ["/dashboard", "/assistant"];
const ONBOARDING_ROUTES = ["/onboarding"];
const AUTH_ROUTES = ["/login"];

export function middleware(request: NextRequest){
    const { pathname } = request.nextUrl;
    const session = request.cookies.get(`a_session_${env.NEXT_PUBLIC_APPWRITE_PROJECT_ID}`);
    const onboardingComplete = request.cookies.get("onboarding_complete")?.value === "true";

    const isDashboardRoute = DASHBOARD_ROUTES.some(route => pathname.startsWith(route));
    const isOnboardingRoute = ONBOARDING_ROUTES.some(route => pathname.startsWith(route));
    const isAuthRoute = AUTH_ROUTES.some(route => pathname.startsWith(route));

    // Not logged in → login
    if ((isDashboardRoute || isOnboardingRoute) && !session) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    // Logged in, onboarding done, tries to re-enter onboarding → dashboard
    if (isOnboardingRoute && session && onboardingComplete) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // Logged in, onboarding not done, tries to access dashboard → onboarding
    if (isDashboardRoute && session && !onboardingComplete) {
        return NextResponse.redirect(new URL("/onboarding", request.url));
    }

    // Logged in, tries to access auth route → dashboard or onboarding
    if (isAuthRoute && session) {
        return NextResponse.redirect(new URL(onboardingComplete ? "/dashboard" : "/onboarding", request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!_next|favicon.ico|icons|images|api).*)"]
}