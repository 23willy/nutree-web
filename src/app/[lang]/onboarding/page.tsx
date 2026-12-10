import OnboardingView from "@/features/user/onboarding/views/OnboardingView";
import {getSessionUser} from "@/features/auth/session.server";
import {cookies} from "next/headers";
import {redirect} from "next/navigation";
import {ONBOARDING_COOKIE, ONBOARDING_COOKIE_MAX_AGE, safeNext} from "@/features/auth/auth.constants";

async function completeOnboarding(target: string) {
    "use server";
    const cookieStore = await cookies();
    cookieStore.set(ONBOARDING_COOKIE, "true", { path: "/", sameSite: "lax", secure: true, maxAge: ONBOARDING_COOKIE_MAX_AGE });
    redirect(safeNext(target) ?? "/dashboard");
}

// async so name field in the can be prefilled
export default async function Page() {
    const user = await getSessionUser();

    return (
        <OnboardingView accountName={user?.name ?? ""} completeOnboarding={completeOnboarding}></OnboardingView>
    )
}