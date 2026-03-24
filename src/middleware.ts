import {NextRequest, NextResponse} from "next/server";

const PROTECTED_ROUTES = ["/dashboard", "/onboarding", "/assistant"];
const AUTH_ROUTES = ["/login"];

export function middleware(request: NextRequest){
    const { pathname } = request.nextUrl;
    const session = request.cookies.get(`a_session_${process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID}`);

    console.log("Session:", session);
    console.log("All cookies:", request.cookies.getAll());
    console.log("Project ID:", process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID);

    const isProtectedRoute = PROTECTED_ROUTES.some(route => pathname.startsWith(route));

    const isAuthRoute = AUTH_ROUTES.some(route => pathname.startsWith(route));

    if (isProtectedRoute && !session) {
        return NextResponse.redirect(new URL("/login", request.url));
    }

    if (isAuthRoute && session) {
        return NextResponse.redirect(new URL("/", request.url));
    }

    return NextResponse.next();

}

export const config = {
    matcher: ["/((?!_next|favicon.ico|icons|images|api).*)"]
}